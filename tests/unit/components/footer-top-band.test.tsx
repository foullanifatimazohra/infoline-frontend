// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import { Footer } from "@/components/layout/footer";
import type { SiteSettingsData } from "@/lib/contact-details";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));
vi.mock("@/components/ui/motion", () => {
  const Box = ({ children, className }: { children?: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  );
  return { Reveal: Box, Stagger: Box, StaggerItem: Box };
});

const locales = { en, ar } as const;
const base: SiteSettingsData = { contactEmail: "a@b.om", contactPhone: "1", socialLinks: [] };
const empty: { status: "empty"; items: [] } = { status: "empty", items: [] };
afterEach(cleanup);

/** The padded top band is the only child carrying `py-12` + the sm:flex-row split. */
const topBand = (c: HTMLElement) => c.querySelector('footer > div > div[class*="lg:px-[50px]"]');

describe.each(["en", "ar"] as const)("footer top band (%s)", (locale) => {
  const ui = (settings: SiteSettingsData | null) =>
    render(
      <NextIntlClientProvider locale={locale} messages={locales[locale]}>
        <Footer settings={settings} columns={empty} legal={empty} />
      </NextIntlClientProvider>,
    ).container;

  it("renders no band when tagline and social links are both missing", () => {
    expect(topBand(ui(null))).toBeNull();
    cleanup();
    expect(topBand(ui({ ...base, footerTagline: "  " }))).toBeNull();
  });

  it("renders the band with tagline only", () => {
    const c = ui({ ...base, footerTagline: "Line one\nLine two" });
    expect(topBand(c)).not.toBeNull();
    expect(c.textContent).toContain("Line two");
  });

  it("renders the band with the four approved social icons only (X, LinkedIn, Facebook, Instagram)", () => {
    const c = ui({
      ...base,
      socialLinks: ["linkedin", "x", "instagram", "facebook", "youtube"].map((platform) => ({
        platform,
        url: `https://example.com/${platform}`,
      })) as SiteSettingsData["socialLinks"],
    });
    expect(topBand(c)).not.toBeNull();
    const links = [...c.querySelectorAll("footer ul li a[target=_blank]")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "https://example.com/x",
      "https://example.com/linkedin",
      "https://example.com/facebook",
      "https://example.com/instagram",
    ]);
  });
});
