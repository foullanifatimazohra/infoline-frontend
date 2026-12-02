import { describe, expect, it } from "vitest";
import { isPreviewContentAllowed } from "@/lib/preview-content";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import {
  EMPTY_HOME_SETTINGS,
  HOME_HERO_FALLBACK_IMAGE,
  HOME_PREVIEW_STATS_FALLBACK,
  previewStatsFallback,
  toHomeFallback,
  withHomeFallback,
  type HomeFallbackCopy,
  type HomeSettings,
} from "@/lib/home-settings";

const fbEn = toHomeFallback(en.HomeV1.fallback as HomeFallbackCopy);
const fbAr = toHomeFallback(ar.HomeV1.fallback as HomeFallbackCopy);

const cmsFull: HomeSettings = {
  hero: {
    headlineLead: "CMS lead",
    headlineAccent: "CMS accent",
    description: "CMS description",
    image: { src: "https://cms.example.test/hero.jpg", alt: "CMS alt" },
    primaryCta: { label: "CMS primary", href: "/solutions" },
    secondaryCta: { label: "CMS secondary", href: "/about" },
  },
  stats: [{ value: "1", unit: null, label: "CMS stat" }],
  clients: { eyebrow: "CMS e", title: "CMS t", description: "CMS d" },
  whatWeDo: { eyebrow: "CMS e", title: "CMS t", description: "CMS d" },
  industries: { eyebrow: "CMS e", title: "CMS t", description: "CMS d" },
  partners: { eyebrow: "CMS e", title: "CMS t", description: "CMS d" },
};

describe("Home fallback copy (locales HomeV1.fallback)", () => {
  it("EN matches the Figma Home AFTER copy and uses the approved Hero photo", () => {
    expect(fbEn.hero.headlineLead).toBe("Customer operations built and managed in");
    expect(fbEn.hero.headlineAccent).toBe("Oman.");
    expect(fbEn.hero.image?.src).toBe(HOME_HERO_FALLBACK_IMAGE);
    expect(fbEn.hero.primaryCta).toEqual({ label: "Talk to Our Team", href: "/contact" });
    expect(fbEn.whatWeDo.description).toMatch(/^Nine capabilities\./);
  });

  it("AR is its own copy, never English", () => {
    expect(fbAr.hero.headlineLead).not.toBe(fbEn.hero.headlineLead);
    expect(fbAr.hero.description).toMatch(/[؀-ۿ]/);
    expect(fbAr.hero.image?.src).toBe(HOME_HERO_FALLBACK_IMAGE);
  });

  it("has no stats fallback (figures await publication approval)", () => {
    expect(fbEn.stats).toEqual([]);
    expect(fbAr.stats).toEqual([]);
  });

  it("an empty string stays omitted (AR partners description has no approved text)", () => {
    expect(fbAr.partners.description).toBeNull();
  });
});

describe("withHomeFallback", () => {
  it("complete CMS data: every CMS value wins", () => {
    expect(withHomeFallback(cmsFull, fbEn)).toEqual(cmsFull);
  });

  it("empty CMS (or a failed request): renders the full fallback", () => {
    expect(withHomeFallback(EMPTY_HOME_SETTINGS, fbEn)).toEqual(fbEn);
  });

  it("partial CMS data: resolves per field", () => {
    const partial: HomeSettings = {
      ...EMPTY_HOME_SETTINGS,
      hero: { ...EMPTY_HOME_SETTINGS.hero, description: "CMS description" },
      whatWeDo: { eyebrow: null, title: "CMS title", description: null },
    };
    const r = withHomeFallback(partial, fbEn);
    expect(r.hero.description).toBe("CMS description");
    expect(r.hero.image).toEqual(fbEn.hero.image);
    expect(r.hero.primaryCta).toEqual(fbEn.hero.primaryCta);
    expect(r.whatWeDo).toEqual({ eyebrow: fbEn.whatWeDo.eyebrow, title: "CMS title", description: fbEn.whatWeDo.description });
  });

  it("never mixes a CMS headline part with a fallback part", () => {
    const leadOnly: HomeSettings = {
      ...EMPTY_HOME_SETTINGS,
      hero: { ...EMPTY_HOME_SETTINGS.hero, headlineLead: "CMS lead only" },
    };
    const r = withHomeFallback(leadOnly, fbEn);
    expect(r.hero.headlineLead).toBe("CMS lead only");
    expect(r.hero.headlineAccent).toBeNull();
  });

  it("replaces a list only when the CMS has none (no merged or duplicated rows)", () => {
    const fbWithStats = { ...fbEn, stats: [{ value: "9", unit: null, label: "fallback" }] };
    expect(withHomeFallback(cmsFull, fbWithStats).stats).toEqual(cmsFull.stats);
    expect(withHomeFallback(EMPTY_HOME_SETTINGS, fbWithStats).stats).toEqual(fbWithStats.stats);
  });
});

describe("Preview-only stats fallback (Figma 636:22576)", () => {
  it("shows the four exact Figma figures in English outside Production", () => {
    for (const allowed of [true]) {
      expect(previewStatsFallback("en", allowed)).toEqual([
        { value: "22", unit: "yrs", label: "Operating in Oman since 2004" },
        { value: "68", unit: null, label: "Clients across six sectors" },
        { value: "400+", unit: null, label: "Omani agents ready to assist you" },
        { value: "6M+", unit: null, label: "Customer transactions a year" },
      ]);
    }
  });

  it("never bypasses the Production publication restriction", () => {
    expect(previewStatsFallback("en", isPreviewContentAllowed("production", "production"))).toEqual([]);
    expect(previewStatsFallback("en", isPreviewContentAllowed(undefined, "production"))).toEqual([]); // unknown host
  });

  it("invents no Arabic figures", () => {
    expect(previewStatsFallback("ar", true)).toEqual([]);
  });

  it("valid CMS stats take precedence; empty CMS stats use the fallback", () => {
    const fb = { ...fbEn, stats: [...HOME_PREVIEW_STATS_FALLBACK] };
    expect(withHomeFallback(cmsFull, fb).stats).toEqual(cmsFull.stats);
    expect(withHomeFallback(EMPTY_HOME_SETTINGS, fb).stats).toHaveLength(4);
  });
});
