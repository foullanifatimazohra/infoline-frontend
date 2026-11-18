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

  // About page copy moved to the CMS (slice 11): the locale files keep only the fixed UI labels,
  // never a second static copy of company figures, credentials, people or CTA wording.
  it.each([
    ["en", en],
    ["ar", ar],
  ])("About page business copy is not shipped as static locale content (%s)", (_l, msgs) => {
    const about = msgs.AboutPage as Record<string, unknown>;
    expect(Object.keys(about).sort()).toEqual(["accountability", "capability", "credentials", "documents", "leadership", "meta", "scale", "vision", "whoWeAre"]);
    for (const section of ["whoWeAre", "accountability", "scale", "credentials", "vision", "capability", "leadership"]) {
      expect(Object.keys(about[section] as object)).toEqual(["eyebrow"]);
    }
    expect(JSON.stringify(about)).not.toMatch(/"(stats|badges|board|ceo|executives|paragraphs|points)"/);
  });

  // Careers page copy moved to the CMS (slice 12): the locale files keep only the fixed UI labels
  // (eyebrows, the hero button, the talent-network block, the vacancies table and the apply UI),
  // never a second static copy of the headline, figures, benefits, traits or closing CTA.
  it.each([
    ["en", en],
    ["ar", ar],
  ])("Careers page business copy is not shipped as static locale content (%s)", (_l, msgs) => {
    const careers = msgs.CareersPage as Record<string, unknown>;
    expect(Object.keys(careers).sort()).toEqual(["apply", "capability", "hero", "learn", "meta", "traits", "vacancies"]);
    expect(Object.keys(careers.hero as object)).toEqual(["cta"]);
    expect(Object.keys(careers.capability as object)).toEqual(["eyebrow"]);
    expect(Object.keys(careers.traits as object)).toEqual(["eyebrow"]);
    expect(Object.keys(careers.learn as object).sort()).toEqual(["cta", "eyebrow"]);
    expect(JSON.stringify(careers)).not.toMatch(/"(stats|chips|items)"/);
    // The year-stamped promotion figure is CMS content now, not a locale string.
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
