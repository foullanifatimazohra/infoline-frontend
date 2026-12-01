import { describe, expect, it } from "vitest";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import { routing } from "@/i18n/routing";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/** Every leaf path, e.g. `Header.nav.0.label`. Arrays are indexed. */
function leaves(value: Json, prefix = ""): Map<string, Json> {
  if (value === null || typeof value !== "object") return new Map([[prefix, value]]);
  const out = new Map<string, Json>();
  for (const [key, child] of Object.entries(value)) {
    for (const [path, leaf] of leaves(child, prefix ? `${prefix}.${key}` : key)) {
      out.set(path, leaf);
    }
  }
  return out;
}

/** ICU argument names, e.g. "{email}" -> ["email"]. */
const placeholders = (value: Json) =>
  typeof value === "string"
    ? [...value.matchAll(/\{\s*([A-Za-z0-9_]+)/g)].map((m) => m[1]).sort()
    : [];

const enLeaves = leaves(en as unknown as Json);
const arLeaves = leaves(ar as unknown as Json);

describe("translation parity (en/ar)", () => {
  it("covers every configured locale", () => {
    expect([...routing.locales].sort()).toEqual(["ar", "en"]);
  });

  it("has the same key paths in both locales", () => {
    const missingInAr = [...enLeaves.keys()].filter((k) => !arLeaves.has(k));
    const missingInEn = [...arLeaves.keys()].filter((k) => !enLeaves.has(k));
    expect({ missingInAr, missingInEn }).toEqual({ missingInAr: [], missingInEn: [] });
  });

  it("uses the same leaf types", () => {
    const mismatched = [...enLeaves].filter(
      ([k, v]) => arLeaves.has(k) && typeof v !== typeof arLeaves.get(k),
    );
    expect(mismatched.map(([k]) => k)).toEqual([]);
  });

  it("uses the same ICU placeholders", () => {
    const mismatched = [...enLeaves]
      .filter(([k]) => arLeaves.has(k))
      .filter(([k, v]) => placeholders(v).join() !== placeholders(arLeaves.get(k)!).join())
      .map(([k]) => k);
    expect(mismatched).toEqual([]);
  });

  // Fallback strings with Figma English but no previously accepted Arabic (Figma
  // has no Arabic frames; client documents are not a permitted source, PM
  // direction 2026-12-01). They stay empty, so the element is omitted in Arabic,
  // instead of an invented translation. Tracked in
  // docs/qa/full-website-figma-parity.md; remove an entry once its Arabic exists.
  const SERVICES = [
    "cx-operations",
    "cx-transformation",
    "quality-as-a-service",
    "training-as-a-service",
    "business-intelligence",
    "workforce-management",
    "technology-services",
    "hr-outsourcing",
  ];
  const AR_TRANSLATION_GAPS = [
    "IndustriesPage.fallback.hero.intro",
    "IndustriesPage.fallback.sectorsDescription",
    "IndustriesPage.fallback.sectorsHeading",
    "IndustriesPage.fallback.cta.heading",
    "IndustriesPage.fallback.cta.description",
    "IndustriesPage.fallback.cta.label",
    ...SERVICES.flatMap((s) => ["headline", "summary", "ctaLabel"].map((f) => `SolutionsPage.fallback.services.${s}.${f}`)),
    "SolutionsPage.fallback.partnerCta.secondaryLabel",
    "AboutPage.fallback.closingCta.description",
    "AboutPage.fallback.closingCta.secondaryLabel",
    "HomeV1.fallback.partners.description",
    ...SERVICES.map((s) => `HomeV1.fallback.capabilities.${s}`),
  ];
  // Structural, not a gap: the accepted Arabic headlines keep a lead + accent
  // split where the Figma English headline is one line.
  const SPLIT_HEADLINES = ["IndustriesPage.fallback.hero.headingAccent", "SolutionsPage.fallback.hero.titleAccent"];

  it("leaves a string empty only when the other locale does too", () => {
    const onlyOneEmpty = [...enLeaves]
      .filter(([k, v]) => arLeaves.has(k) && (v === "") !== (arLeaves.get(k) === ""))
      .map(([k]) => k);
    expect(onlyOneEmpty.sort()).toEqual([...AR_TRANSLATION_GAPS, ...SPLIT_HEADLINES].sort());
  });

  // Index-aligned label/key arrays drive the contact form's API mapping.
  it.each(["projectType", "timeline"])("keeps %s labels and API keys index-aligned", (name) => {
    for (const messages of [en, ar]) {
      const form = messages.ContactPage.form as Record<string, unknown>;
      const options = form[`${name}Options`] as string[];
      const keys = form[`${name}Keys`] as string[];
      expect(options).toHaveLength(keys.length);
    }
    expect(ar.ContactPage.form[`${name}Keys` as "projectTypeKeys"]).toEqual(
      en.ContactPage.form[`${name}Keys` as "projectTypeKeys"],
    );
  });
});
