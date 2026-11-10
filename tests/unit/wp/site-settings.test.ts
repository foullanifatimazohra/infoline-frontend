import { describe, expect, it } from "vitest";
import { normalizeSiteSettings } from "@/lib/wp/normalize";
import { resolveContact, socialItems, telHref } from "@/lib/contact-details";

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
    const empty = { contactEmail: null, contactPhone: null, socialLinks: [] };
    expect(normalizeSiteSettings(null)).toEqual(empty);
    expect(normalizeSiteSettings({ siteSettings: null } as never)).toEqual(empty);
    expect(
      normalizeSiteSettings(raw({ contactEmail: "nope", contactPhone: "call us", socialLinks: null })),
    ).toEqual(empty);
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
