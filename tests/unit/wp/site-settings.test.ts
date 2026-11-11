import { describe, expect, it } from "vitest";
import { normalizeSiteSettings } from "@/lib/wp/normalize";
import { resolveContact, socialItems, taglineLines, telHref } from "@/lib/contact-details";

const raw = (siteGlobal: unknown) => ({ siteSettings: { siteGlobal } }) as never;

describe("normalizeSiteSettings", () => {
  it("reads the live shape: platform arrives as a list", () => {
    const s = normalizeSiteSettings(
      raw({
        contactEmail: "connect@infoline.om",
        contactPhone: "+968 2416 2626",
        socialLinks: [
          { platform: ["linkedin"], url: "https://www.linkedin.com/company/infolineoman/" },
          { platform: ["youtube"], url: "https://www.youtube.com/@Infoline_OM" },
        ],
      }),
    );
    expect(s.contactEmail).toBe("connect@infoline.om");
    expect(s.contactPhone).toBe("+968 2416 2626");
    expect(s.socialLinks.map((l) => l.platform)).toEqual(["linkedin", "youtube"]);
  });

  it("drops unsupported platforms, empty/invalid/unsafe URLs and duplicates", () => {
    const s = normalizeSiteSettings(
      raw({
        socialLinks: [
          { platform: ["tiktok"], url: "https://tiktok.com/x" },
          { platform: ["x"], url: "" },
          { platform: ["x"], url: "#" },
          { platform: ["instagram"], url: "javascript:alert(1)" },
          { platform: ["facebook"], url: "not a url" },
          { platform: ["linkedin"], url: "https://a.example/one" },
          { platform: ["linkedin"], url: "https://a.example/two" },
          { platform: null, url: "https://a.example/three" },
        ],
      }),
    );
    expect(s.socialLinks).toEqual([{ platform: "linkedin", url: "https://a.example/one" }]);
  });

  it("returns empty, never invented, values for null or malformed data", () => {
    const empty = {
      contactEmail: null,
      contactPhone: null,
      footerTagline: null,
      socialHeading: null,
      legalName: null,
      socialLinks: [],
    };
    expect(normalizeSiteSettings(null)).toEqual(empty);
    expect(normalizeSiteSettings({ siteSettings: null } as never)).toEqual(empty);
    expect(
      normalizeSiteSettings(raw({ contactEmail: "nope", contactPhone: "call us", socialLinks: null })),
    ).toEqual(empty);
  });
});

describe("normalizeSiteSettings — localized text", () => {
  const full = {
    siteSettings: {
      siteGlobal: { footerTagline: "EN tag", socialHeading: "Connect", legalName: "INFOLINE LLC" },
      siteGlobalAr: { footerTaglineAr: "وسم", socialHeadingAr: "تابعنا", legalNameAr: "إنفولاين" },
    },
  } as never;

  it("picks the active language's group", () => {
    expect(normalizeSiteSettings(full, "en")).toMatchObject({
      footerTagline: "EN tag",
      socialHeading: "Connect",
      legalName: "INFOLINE LLC",
    });
    expect(normalizeSiteSettings(full, "ar")).toMatchObject({
      footerTagline: "وسم",
      socialHeading: "تابعنا",
      legalName: "إنفولاين",
    });
  });

  it("never borrows English for an empty/blank/missing Arabic field", () => {
    const raw = {
      siteSettings: {
        siteGlobal: { footerTagline: "EN tag", socialHeading: "Connect", legalName: "INFOLINE LLC" },
        siteGlobalAr: { footerTaglineAr: "   ", socialHeadingAr: null },
      },
    } as never;
    expect(normalizeSiteSettings(raw, "ar")).toMatchObject({
      footerTagline: null,
      socialHeading: null,
      legalName: null,
    });
    expect(normalizeSiteSettings({ siteSettings: { siteGlobal: {} } } as never, "ar").footerTagline).toBeNull();
  });
});

describe("taglineLines", () => {
  it("splits at sentence ends (EN and AR) and honours editor line breaks", () => {
    expect(taglineLines("A one. B two. C three.")).toEqual(["A one.", "B two.", "C three."]);
    expect(taglineLines("عمليات صُنعت في عُمان. تقنية تصنع النتائج.")).toHaveLength(2);
    expect(taglineLines("First\nSecond. Still second")).toEqual(["First", "Second. Still second"]);
    expect(taglineLines("  ")).toEqual([]);
    expect(taglineLines(null)).toEqual([]);
  });
});

describe("contact helpers", () => {
  const fallback = { email: "static@infoline.om", phone: "+968 0000 0000" };

  it("CMS wins over the static fallback, field by field", () => {
    const cms = { contactEmail: "connect@infoline.om", contactPhone: null, socialLinks: [] };
    expect(resolveContact(cms, fallback)).toEqual({
      email: "connect@infoline.om",
      phone: "+968 0000 0000",
    });
    expect(resolveContact(null, fallback)).toEqual(fallback);
  });

  it("builds a clean tel: href", () => {
    expect(telHref("+968 2416 2626")).toBe("tel:+96824162626");
  });

  it("socialItems is empty without CMS data and labels come from the locale", () => {
    expect(socialItems(null, {})).toEqual([]);
    const settings = {
      contactEmail: null,
      contactPhone: null,
      socialLinks: [{ platform: "x" as const, url: "https://x.com/a" }],
    };
    expect(socialItems(settings, { x: "X" })).toEqual([
      { platform: "x", url: "https://x.com/a", label: "X" },
    ]);
  });
});
