import { describe, expect, it } from "vitest";
import { EMPTY_CAREERS_PAGE, careersFallback, withCareersFallback } from "@/lib/careers-page";

describe("Careers fallback", () => {
  it("EN from Figma Careers AFTER, AR from the accepted pre-CMS copy", () => {
    const en = careersFallback("en");
    expect(en.hero.title).toBe("Build your career with a trusted team.");
    expect(en.whyJoin.benefits.map((b) => b.title)).toHaveLength(4);
    expect(en.whyJoin.benefits[0].icon?.src).toBe("/assets/careers/learn/1.svg");
    expect(en.traits.items).toHaveLength(6);
    expect(en.closingCta.primary).toEqual({ label: "Send a general application", href: "/contact?route=careers" });
    expect(careersFallback("ar").hero.description).toMatch(/[؀-ۿ]/);
  });

  it("keeps approval-gated capability figures and the Talent Network out", () => {
    for (const fb of [careersFallback("en"), careersFallback("ar")]) {
      expect(fb.capability).toEqual(EMPTY_CAREERS_PAGE.capability);
      expect(fb.closingCta.secondary).toBeNull();
    }
  });

  it("empty CMS renders the fallback; CMS values and lists win", () => {
    const fb = careersFallback("en");
    expect(withCareersFallback(EMPTY_CAREERS_PAGE, fb)).toEqual(fb);
    const cms = {
      ...EMPTY_CAREERS_PAGE,
      hero: { ...EMPTY_CAREERS_PAGE.hero, title: "CMS" },
      traits: { heading: null, intro: null, items: [{ title: "CMS trait", description: null }] },
    };
    const r = withCareersFallback(cms, fb);
    expect(r.hero.title).toBe("CMS");
    expect(r.hero.description).toBe(fb.hero.description);
    expect(r.traits.items).toEqual([{ title: "CMS trait", description: null }]);
  });
});
