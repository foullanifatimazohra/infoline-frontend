// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { buildMenuTree, toFooterColumns, type RawMenuItem } from "@/lib/navigation";

let pathname = "/about";
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={`/en${href === "/" ? "" : href}`} {...rest}>
      {children}
    </a>
  ),
  usePathname: () => pathname,
  useRouter: () => ({ replace: vi.fn() }),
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
vi.mock("@/components/layout/header/language-switcher", () => ({ default: () => <div /> }));
vi.mock("@/components/layout/header/theme", () => ({ useHeaderForceLight: () => false }));

afterEach(cleanup);

const row = (id: number, parent: number | null, order: number, label: string, url: string | null): RawMenuItem => ({
  databaseId: id,
  parentDatabaseId: parent,
  order,
  label,
  url,
  path: url,
});

const ok = <T,>(items: T[]) => ({ status: "ok" as const, items });
const empty = { status: "empty" as const, items: [] as [] };
const failed = { status: "error" as const, items: [] as [] };

const HEADER = buildMenuTree([
  row(1, null, 1, "Solutions", "/solutions"),
  row(2, null, 2, "About", "/about"),
  row(3, null, 3, "Partners", "https://example.org/partners"),
  row(4, null, 4, "Soon", "#"),
]);

const renderHeader = (menu: Parameters<typeof Header>[0]["menu"], locale: "en" | "ar" = "en") =>
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : ar}>
      <Header menu={menu} />
    </NextIntlClientProvider>,
  );

describe("Header (CMS menu)", () => {
  it("renders CMS items in order, marks the current route, and keeps real links", () => {
    pathname = "/about";
    renderHeader(ok(HEADER));
    const nav = document.querySelector("header nav") as HTMLElement;
    expect(nav.textContent).toBe("SolutionsAboutPartnersSoon");
    expect(within(nav).getByRole("link", { name: "About" }).getAttribute("aria-current")).toBe("page");
    expect(nav.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    const external = within(nav).getByRole("link", { name: "Partners" });
    expect(external.getAttribute("href")).toBe("https://example.org/partners");
    expect(external.getAttribute("target")).toBe("_blank");
    expect(external.getAttribute("rel")).toContain("noopener");
  });

  it("renders a placeholder (#) as non-navigating text, not a link", () => {
    renderHeader(ok(HEADER));
    expect(screen.queryByRole("link", { name: "Soon" })).toBeNull();
    expect(screen.getAllByText("Soon")[0].tagName).toBe("SPAN");
  });

  it("opens the mobile drawer with the same CMS items and closes it on Escape", () => {
    renderHeader(ok(HEADER));
    const toggle = screen.getByRole("button", { name: en.Header.menuToggle });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const drawer = document.getElementById(toggle.getAttribute("aria-controls")!) as HTMLElement;
    expect(within(drawer).getByRole("link", { name: "Solutions" })).toBeTruthy();
    expect(within(drawer).queryByRole("link", { name: "Soon" })).toBeNull();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
  });

  it("renders Arabic menu records as given", () => {
    renderHeader(ok(buildMenuTree([row(1, null, 1, "الحلول", "/solutions")])), "ar");
    expect(document.querySelector("header nav")!.textContent).toBe("الحلول");
  });

  it.each([
    ["empty", empty],
    ["error", failed],
  ])("with a %s menu renders no nav, no static items, and keeps logo and CTA", (status, menu) => {
    renderHeader(menu);
    const header = document.querySelector("header") as HTMLElement;
    expect(header.getAttribute("data-nav-status")).toBe(status);
    expect(header.querySelector("nav")).toBeNull();
    expect(screen.queryByText("Solutions")).toBeNull();
    expect(screen.getByRole("img", { name: en.Header.logoAlt })).toBeTruthy();
  });
});

const FOOTER = toFooterColumns(
  buildMenuTree([
    row(10, null, 1, "Company", "#"),
    row(11, 10, 2, "About", "/about"),
    row(12, 10, 3, "Soon", "#"),
    row(20, null, 4, "Get in Touch", "#"),
    row(21, 20, 5, "Contact us", "/contact"),
  ]),
);
const LEGAL = buildMenuTree([row(30, null, 1, "Privacy policy", "/privacy-policy"), row(31, null, 2, "Terms", "#")]);

const renderFooter = (
  columns: Parameters<typeof Footer>[0]["columns"],
  legal: Parameters<typeof Footer>[0]["legal"],
) =>
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <Footer settings={null} columns={columns} legal={legal} />
    </NextIntlClientProvider>,
  );

describe("Footer (CMS site settings)", () => {
  const cms = {
    contactEmail: null,
    contactPhone: null,
    footerTagline: "Line one. Line two.",
    socialHeading: "Connect with us",
    legalName: "INFOLINE LLC",
    socialLinks: [{ platform: "linkedin", url: "https://example.com/li" }],
  };
  const renderWith = (settings: Parameters<typeof Footer>[0]["settings"]) =>
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <Footer settings={settings} columns={ok(FOOTER)} legal={ok(LEGAL)} />
      </NextIntlClientProvider>,
    );

  it("renders tagline lines, social heading and legal name from the CMS", () => {
    renderWith(cms);
    const footer = document.querySelector("footer") as HTMLElement;
    expect(footer.textContent).toContain("Line one.");
    expect(footer.textContent).toContain("Line two.");
    expect(footer.querySelectorAll("p.text-lg-plus br")).toHaveLength(1);
    expect(within(footer).getByText("Connect with us")).toBeTruthy();
    expect(within(footer).getByText("© 2026 INFOLINE LLC")).toBeTruthy();
  });

  it("shows no static copy when the CMS values are missing", () => {
    renderWith({ ...cms, footerTagline: null, socialHeading: null, legalName: null });
    const footer = document.querySelector("footer") as HTMLElement;
    expect(footer.querySelector("p.text-lg-plus")).toBeNull();
    expect(within(footer).queryByText("Connect with us")).toBeNull();
    expect(within(footer).queryByText(/Operations built in Oman/)).toBeNull();
    expect(within(footer).getByText("© 2026")).toBeTruthy();
  });
});

describe("Footer (CMS menus)", () => {
  it("renders groups as titled columns with their links, in order", () => {
    renderFooter(ok(FOOTER), ok(LEGAL));
    const footer = document.querySelector("footer") as HTMLElement;
    expect(within(footer).getByText("Company").tagName).toBe("P");
    expect(within(footer).getByRole("link", { name: "About" }).getAttribute("href")).toBe("/en/about");
    expect(within(footer).queryByRole("link", { name: "Soon" })).toBeNull();
    expect(within(footer).getByText("Soon").tagName).toBe("SPAN");
    const titles = [...footer.querySelectorAll("p.mb-6")].map((p) => p.textContent);
    // The CMS still labels this column "Get in Touch"; the footer shows the Figma wording (636:22757).
    expect(titles).toEqual(["Company", "Get in touch"]);
  });

  it("renders legal links from the CMS and a placeholder as text", () => {
    renderFooter(ok(FOOTER), ok(LEGAL));
    const footer = document.querySelector("footer") as HTMLElement;
    expect(within(footer).getByRole("link", { name: "Privacy policy" }).getAttribute("href")).toBe(
      "/en/privacy-policy",
    );
    expect(within(footer).queryByRole("link", { name: "Terms" })).toBeNull();
    expect(within(footer).getByText("Terms")).toBeTruthy();
  });

  it.each([
    ["empty", empty],
    ["error", failed],
  ])("with %s menus renders no columns or legal links and no static content", (status, menu) => {
    renderFooter(menu, menu);
    const footer = document.querySelector("footer") as HTMLElement;
    expect(footer.getAttribute("data-nav-status")).toBe(status);
    expect(footer.getAttribute("data-legal-status")).toBe(status);
    expect(within(footer).queryByText("Company")).toBeNull();
    expect(within(footer).queryByRole("link", { name: /privacy/i })).toBeNull();
    expect(within(footer).getByText(en.Footer.copyright)).toBeTruthy();
  });
});
