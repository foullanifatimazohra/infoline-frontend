// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import { Footer } from "@/components/layout/footer";
import Rail from "@/components/sections/contact/rail";
import { socialItems } from "@/lib/contact-details";
import type { SiteSettingsData } from "@/lib/contact-details";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} />,
}));
vi.mock("@/components/ui/motion", () => {
  const Box = ({ children, className }: { children?: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  );
  return { Reveal: Box, Stagger: Box, StaggerItem: Box };
});

const locales = { en, ar } as const;
const SETTINGS: SiteSettingsData = {
  socialHeading: "CMS heading",
  contactEmail: "connect@infoline.om",
  contactPhone: "+968 2416 2626",
  socialLinks: [
    { platform: "linkedin", url: "https://www.linkedin.com/company/infolineoman/" },
    { platform: "x", url: "https://twitter.com/infoline_om" },
    { platform: "instagram", url: "https://www.instagram.com/infoline.om/" },
    { platform: "facebook", url: "https://www.facebook.com/InfolineOm/" },
    { platform: "youtube", url: "https://www.youtube.com/@Infoline_OM" },
  ],
};

function renderIn(locale: "en" | "ar", ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale={locale} messages={locales[locale]}>
      {ui}
    </NextIntlClientProvider>,
  );
}
/** Labelled links are the socials, plus the Contact map. */
const socialLinks = () =>
  screen.queryAllByRole("link").filter((a) => a.getAttribute("aria-label") && !a.getAttribute("href")?.includes("/maps/"));
afterEach(cleanup);

describe.each(["en", "ar"] as const)("site settings UI (%s)", (locale) => {
  const labels: Record<string, string> = locales[locale].Footer.socialLabels;

  it("Footer renders only X, LinkedIn, Facebook and Instagram (client review item 20), with CMS URLs, localized labels and no '#'", () => {
    renderIn(locale, <Footer settings={SETTINGS} columns={{ status: "empty", items: [] }} legal={{ status: "empty", items: [] }} />);
    for (const platform of ["x", "linkedin", "facebook", "instagram"]) {
      const { url } = SETTINGS.socialLinks.find((l) => l.platform === platform)!;
      const link = screen.getByRole("link", { name: labels[platform] });
      expect(link.getAttribute("href")).toBe(url);
      expect(link.getAttribute("target")).toBe("_blank");
    }
    expect(screen.queryByRole("link", { name: labels.youtube })).toBeNull();
    expect(socialLinks().map((a) => a.getAttribute("aria-label"))).toEqual([labels.x, labels.linkedin, labels.facebook, labels.instagram]);
    expect(screen.getByText("CMS heading")).toBeTruthy();
  });

  it("Footer hides the social block entirely when the CMS is unavailable", () => {
    renderIn(locale, <Footer settings={null} columns={{ status: "empty", items: [] }} legal={{ status: "empty", items: [] }} />);
    expect(screen.queryByText(/Connect with us|تابعنا على/)).toBeNull();
    expect(socialLinks()).toHaveLength(0);
  });

  it("Rail shows CMS contact details and socials, and no fax", () => {
    renderIn(
      locale,
      <Rail
        contact={{ email: "connect@infoline.om", phone: "+968 2416 2626" }}
        socials={socialItems(SETTINGS, labels)}
      />,
    );
    expect(screen.getByRole("link", { name: "connect@infoline.om" }).getAttribute("href")).toBe(
      "mailto:connect@infoline.om",
    );
    expect(screen.getByRole("link", { name: "+968 2416 2626" }).getAttribute("href")).toBe(
      "tel:+96824162626",
    );
    expect(document.body.textContent).not.toMatch(/fax|فاكس/i);
    // Figma Contact 636:21363: exactly LinkedIn, X, Facebook (in that order); Instagram and YouTube are not shown here.
    expect(socialLinks().map((a) => a.getAttribute("href"))).toEqual([
      "https://www.linkedin.com/company/infolineoman/",
      "https://twitter.com/infoline_om",
      "https://www.facebook.com/InfolineOm/",
    ]);
  });

  it("Rail map links to the head office listing on Google Maps in a new tab", () => {
    renderIn(locale, <Rail contact={{ email: "connect@infoline.om", phone: "+968 2416 2626" }} socials={[]} />);
    const map = screen.getByRole("link", { name: locales[locale].ContactPage.sidebar.office.mapLink });
    const url = new URL(map.getAttribute("href")!);
    expect(url.origin + url.pathname).toBe("https://www.google.com/maps/search/");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      api: "1",
      query: "23.5650853,58.1673459",
      query_place_id: "ChIJKVIkJgDjjT4RuNfCnJlSDzA",
      hl: locale,
    });
    expect(map.getAttribute("target")).toBe("_blank");
    expect(map.getAttribute("rel")).toContain("noopener");
  });

  it("Rail omits the Follow us card when there are no social links", () => {
    renderIn(
      locale,
      <Rail contact={{ email: "connect@infoline.om", phone: "+968 2416 2626" }} socials={[]} />,
    );
    expect(screen.queryByText(locales[locale].ContactPage.sidebar.social.title)).toBeNull();
  });
});
