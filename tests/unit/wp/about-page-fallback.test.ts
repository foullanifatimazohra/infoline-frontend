import { describe, expect, it } from "vitest";
import { EMPTY_ABOUT_PAGE, aboutFallback, withAboutFallback, type AboutPageContent } from "@/lib/about-page";

const en = aboutFallback("en");
const ar = aboutFallback("ar");

describe("About fallback content", () => {
  it("EN follows Figma About AFTER", () => {
    expect(en.hero.title).toBe("Running customer operations from Oman since 2004");
    expect(en.accountability.heading).toBe("Built on trust. Proven through operations.");
    expect(en.accountability.items.map((i) => i.title)).toHaveLength(4);
    expect(en.closingCta.primary).toEqual({ label: "Talk to Our Team", href: "/contact" });
    expect(en.credentials.items.map((i) => i.logo?.src)).toEqual(["/assets/about/badge1.svg", "/assets/about/badge2.svg"]);
  });

  it("AR is Arabic copy, never English", () => {
    // The client's approved Arabic (file 02).
    expect(ar.accountability.heading).toBe("بنيت على ثقةٍ تتجلى في العمليات");
    expect(ar.closingCta.secondary?.label).toBe("استكشف قدراتنا");
    expect(ar.hero.title).not.toBe(en.hero.title);
  });

  it("keeps statistics and personal information out (Scale, Leadership, capability figures)", () => {
    expect(en.hero.description).toBe("Based at Knowledge Oasis Muscat");
    for (const fb of [en, ar]) {
      expect(fb.scale).toEqual(EMPTY_ABOUT_PAGE.scale);
      expect(fb.leadership).toEqual(EMPTY_ABOUT_PAGE.leadership);
      expect(fb.capability.items).toEqual([]);
    }
  });
});

describe("withAboutFallback", () => {
  it("empty CMS (or a failed request) renders the fallback", () => {
    expect(withAboutFallback(EMPTY_ABOUT_PAGE, en)).toEqual(en);
  });

  it("a CMS accountability intro replaces the static points instead of repeating them", () => {
    const cms: AboutPageContent = { ...EMPTY_ABOUT_PAGE, accountability: { heading: "H", intro: "All four points.", items: [] } };
    expect(withAboutFallback(cms, ar).accountability).toEqual(cms.accountability);
  });

  it("CMS values win per field and CMS lists are never merged with fallback rows", () => {
    const cms: AboutPageContent = {
      ...EMPTY_ABOUT_PAGE,
      hero: { ...EMPTY_ABOUT_PAGE.hero, title: "CMS title" },
      accountability: { heading: null, intro: null, items: [{ title: "CMS item", description: null }] },
      leadership: { heading: "CMS leadership", intro: null, members: [{ name: "A", role: null, bio: null, photo: null }] },
    };
    const r = withAboutFallback(cms, en);
    expect(r.hero.title).toBe("CMS title");
    expect(r.hero.eyebrow).toBe(en.hero.eyebrow);
    expect(r.accountability.items).toEqual([{ title: "CMS item", description: null }]);
    expect(r.accountability.heading).toBe(en.accountability.heading);
    expect(r.leadership).toEqual(cms.leadership);
  });

  it("a CMS poster or video keeps the CMS media pair", () => {
    const cms: AboutPageContent = {
      ...EMPTY_ABOUT_PAGE,
      hero: { ...EMPTY_ABOUT_PAGE.hero, poster: { src: "https://cms.example.test/p.jpg", alt: "" } },
    };
    const r = withAboutFallback(cms, en);
    expect(r.hero.poster?.src).toBe("https://cms.example.test/p.jpg");
    expect(r.hero.video).toBeNull();
  });
});
