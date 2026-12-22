import { describe, expect, it } from "vitest";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";

// Home hero statistics moved to the CMS Home Settings (slice 10): the locale files must not
// carry a second, static copy of company figures. Content lives in WordPress.
describe("approved statistics content", () => {
  it.each([
    ["en", en],
    ["ar", ar],
  ])("home hero copy and statistics are not shipped as static locale content (%s)", (_l, msgs) => {
    expect("hero" in msgs.HomeV1).toBe(false);
    expect(JSON.stringify(msgs.HomeV1)).not.toContain('"stats"');
  });

  // About page copy moved to the CMS (slice 11). Owner direction 2026-12-01 adds a Figma-derived
  // static fallback, kept in one place (`AboutPage.fallback`, read by lib/about-page.ts). It
  // never carries statistics (Scale) or personal information (Leadership).
  it.each([
    ["en", en],
    ["ar", ar],
  ])("About page business copy is not shipped as static locale content (%s)", (_l, msgs) => {
    const about = msgs.AboutPage as Record<string, unknown>;
    expect(Object.keys(about).sort()).toEqual(["accountability", "capability", "credentials", "documents", "fallback", "leadership", "meta", "scale", "vision", "whoWeAre"]);
    for (const section of ["whoWeAre", "accountability", "scale", "credentials", "vision", "capability", "leadership"]) {
      expect(Object.keys(about[section] as object)).toEqual(
        // Leadership also carries its group labels and biography strings (UI text, not people).
        section === "leadership"
          ? ["eyebrow", "boardLabel", "executiveLabel", "viewBiography", "viewBiographyOf", "close", "biography"]
          : ["eyebrow"],
      );
    }
    const { fallback, ...labels } = about;
    expect(JSON.stringify(labels)).not.toMatch(/"(stats|badges|board|ceo|executives|paragraphs|points)"/);
    const fb = fallback as Record<string, unknown>;
    expect(Object.keys(fb)).not.toContain("scale");
    expect(Object.keys(fb)).not.toContain("leadership");
    // Statistics and people stay out; the Omantel descriptor is Figma About AFTER copy (636:23195).
    expect(JSON.stringify(fb)).not.toMatch(/1,400|6M|Chairman|Chief Executive/);
  });

  // Careers page copy moved to the CMS (slice 12): the locale files keep only the fixed UI labels
  // (eyebrows, the hero button, the talent-network block, the vacancies table and the apply UI),
  // never a second static copy of the headline, figures, benefits, traits or closing CTA.
  it.each([
    ["en", en],
    ["ar", ar],
  ])("Careers page business copy is not shipped as static locale content (%s)", (_l, msgs) => {
    const careers = msgs.CareersPage as Record<string, unknown>;
    expect(Object.keys(careers).sort()).toEqual(["apply", "capability", "fallback", "hero", "learn", "meta", "traits", "vacancies"]);
    expect(Object.keys(careers.hero as object)).toEqual(["cta"]);
    expect(Object.keys(careers.capability as object)).toEqual(["eyebrow"]);
    expect(Object.keys(careers.traits as object)).toEqual(["eyebrow"]);
    expect(Object.keys(careers.learn as object).sort()).toEqual(["cta", "eyebrow"]);
    const { fallback: careersFallback, ...careersLabels } = careers;
    expect(JSON.stringify(careersLabels)).not.toMatch(/"(stats|chips|items)"/);
    // The approved fallback (owner direction 2026-12-01) never carries the gated capability figures.
    expect(Object.keys(careersFallback as object)).not.toContain("capability");
    expect(JSON.stringify(careersFallback)).not.toMatch(/80%|100%|Talent Network|شبكة المواهب/);
    // The year-stamped promotion figure is CMS content, never a locale string; the Omanisation
    // figures await approval, so no fallback carries them.
    expect(JSON.stringify(msgs)).not.toContain("promoted in 2026");
  });

  // Designer review of 2026-11-05 (#7) supersedes the older Figma 406:3795 year.
  it("company founding year is 2004 in every locale and statistic", () => {
    expect(en.Proof.stats[0].label).toBe("In continuous operation since 2004.");
    expect(ar.Proof.stats[0].label).toBe("في تشغيل متواصل منذ 2004.");
    expect(JSON.stringify(en)).not.toContain("since 2003");
    expect(JSON.stringify(ar)).not.toContain("منذ 2003");
  });
});
