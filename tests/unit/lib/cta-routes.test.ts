import { describe, expect, it, vi } from "vitest";
import { resolveCtaHref } from "@/lib/case-studies";
import { resolveIndustryHref } from "@/lib/industries";
import { toServices } from "@/lib/solutions";
import { isRoutableInternalPath } from "@/lib/routes";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import type { Solution } from "@/lib/wp/types";

/** CMS CTA destinations must be pages this frontend serves (Slice 8, Task A). */

const CMS = "https://cms.example.test";

describe("isRoutableInternalPath", () => {
  it.each([
    "/",
    "/contact",
    "/contact/",
    "/about",
    "/solutions",
    "/solutions/managed-branch-retail",
    "/solutions/managed-branch-retail/",
    "/industries",
    "/careers",
    "/privacy-policy",
    "/terms-and-conditions",
    "/blog",
    "/blog/some-post",
    "/insights/some-insight",
    "/contact#form",
    "/careers?x=1#vacancies",
    "/blog/%D9%85%D9%82%D8%A7%D9%84",
  ])("serves %s", (p) => expect(isRoutableInternalPath(p)).toBe(true));

  it.each([
    "/solutions/people-finance-outsourcing/", // pillar path from the CMS: no such route
    "/solutions/cx-operations",
    "/industries/banking",
    "/blog/copc-audit", // removed article
    "/case-studies", // hidden until approved (CASE_STUDIES_VISIBLE)
    "/case-studies/some-case",
    "/blog/a/b",
    "/nope",
    "/contact/extra",
    "contact",
    "",
  ])("does not serve %s", (p) => expect(isRoutableInternalPath(p)).toBe(false));
});

describe("resolveCtaHref route check", () => {
  it("keeps legitimate internal routes, anchors and external links", () => {
    expect(resolveCtaHref("/contact")).toBe("/contact");
    expect(resolveCtaHref("/ar/solutions/managed-branch-retail/")).toBe("/solutions/managed-branch-retail/");
    expect(resolveCtaHref("#form")).toBe("#form");
    expect(resolveCtaHref("https://example.com/x")).toBe("https://example.com/x");
  });

  it("drops a well-formed path to a missing page and reports it once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveCtaHref("/solutions/unique-missing-pillar/")).toBeNull();
    expect(resolveCtaHref("/ar/solutions/unique-missing-pillar/")).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0][0])).toContain("/solutions/unique-missing-pillar/");
  });

  it("applies to the shared Industries/Solutions resolver too", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveIndustryHref("/solutions/people-finance-outsourcing/", CMS)).toBeNull();
    expect(resolveIndustryHref("/contact", CMS)).toBe("/contact");
  });
});

describe("resolveCtaHref locale prefixes (SOL-03)", () => {
  const prefixed = ["", ...routing.locales.map((l) => `/${l}`)];

  it.each(prefixed)("'%s/contact' lands on the active locale's contact page, never a doubled prefix", (prefix) => {
    const href = resolveCtaHref(`${prefix}/contact`);
    expect(href).toBe("/contact");
    // The rendered URL, as the router's locale-aware Link builds it.
    for (const locale of routing.locales) expect(getPathname({ href: href!, locale })).toBe(`/${locale}/contact`);
  });

  it.each(prefixed.slice(1))("%s keeps query, hash, trailing slash and the home page", (prefix) => {
    expect(resolveCtaHref(`${prefix}/contact?x=1#form`)).toBe("/contact?x=1#form");
    expect(resolveCtaHref(`${prefix}/contact/`)).toBe("/contact/");
    expect(resolveCtaHref(prefix)).toBe("/");
    expect(resolveCtaHref(`${prefix}/`)).toBe("/");
  });

  it.each([
    "/en/solutions/people-finance-outsourcing/", // allowlist still applies after the prefix
    "/en/nope",
    "/english/contact", // only a whole segment is a prefix
    "/fr/contact", // unsupported locale
    "/en/en/contact", // one prefix only
    "/en/ar/contact",
    "/en//evil.example", // must not become protocol-relative
    "/ar//evil.example",
    "/en/javascript:alert(1)",
    "//en/contact",
    "en/contact",
  ])("still rejects %s", (raw) => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(resolveCtaHref(raw)).toBeNull();
  });

  it("leaves external URLs untouched and the CMS host hidden", () => {
    expect(resolveCtaHref("https://example.com/en/contact")).toBe("https://example.com/en/contact");
    expect(resolveIndustryHref(`${CMS}/en/contact`, CMS)).toBeNull();
    expect(resolveIndustryHref("/en/contact", CMS)).toBe("/contact");
  });
});

describe("Solutions CTA", () => {
  const item = (url: string | null): Solution =>
    ({
      databaseId: 1,
      title: "CX Operations",
      uri: "/solutions/cx-operations/",
      supportingDescription: null,
      problemStatement: null,
      services: [],
      icon: null,
      image: null,
      cta: { label: "Learn more", url },
    }) as unknown as Solution;

  it("hides the button for a nonexistent destination and keeps a valid one", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(toServices([item("/solutions/people-finance-outsourcing/")], CMS)[0].cta).toBeNull();
    expect(toServices([item("/contact")], CMS)[0].cta).toEqual({ label: "Learn more", href: "/contact" });
    expect(toServices([item(`${CMS}/careers/`)], CMS)[0].cta).toBeNull(); // CMS host stays hidden
  });
});
