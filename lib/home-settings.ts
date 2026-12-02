import { cache } from "react";
import {
  getHomeSettings,
  type RawHomeHero,
  type RawHomeLanguage,
  type RawHomeSection,
  type RawHomeSettings,
  type RawHomeStat,
  type WpLocale,
} from "@/lib/wp/api";
import { resolveMenuTarget } from "@/lib/menu-model";
import { isPreviewContentAllowed } from "@/lib/preview-content";
import { getTranslations } from "next-intl/server";

/**
 * Server-side Home Settings (ACF options page, EN `homePage` / AR `homePageAr`).
 * Covers the Hero (copy, image, CTAs), the stats rail and the eyebrow/title/
 * description of the Clients, What we do, Industries and Partners sections.
 *
 * The CMS mapping itself has no static values: a field the CMS has not filled
 * maps to `null` (or an empty list). `getHomeSettingsSafe` then completes each
 * missing field from the approved fallback of the same language (see "Static
 * fallback" below); an element is omitted only when neither has a value.
 * Arabic never borrows English values. Why Trust, What Changes and Three Ways are not part of this
 * contract (PM-04) and stay static.
 *
 * The result separates the four situations the Content Team and Backend care about:
 * - `status: "error"`   the CMS request failed (nothing is known about content);
 * - `status: "empty"`   the CMS answered but no field of this language is filled;
 * - `status: "ok"`      at least one field is filled;
 * - `issues`            per-field problems in otherwise usable content: a field
 *                       left empty that its partner needs (`missing`), or a CTA
 *                       whose URL cannot be used (`invalid-url`).
 */

export type HomeImage = { src: string; alt: string };
export type HomeCta = { label: string; href: string };
export type HomeHero = {
  headlineLead: string | null;
  headlineAccent: string | null;
  description: string | null;
  image: HomeImage | null;
  primaryCta: HomeCta | null;
  secondaryCta: HomeCta | null;
};
export type HomeStat = { value: string; unit: string | null; label: string };
export type HomeSectionCopy = {
  eyebrow: string | null;
  title: string | null;
  description: string | null;
};

export type HomeSettingsIssue = {
  /** Contract path in the English group naming, e.g. `hero.primaryUrl`, `stats[2].label`. */
  field: string;
  kind: "missing" | "invalid-url" | "invalid-image";
};

export type HomeSettings = {
  hero: HomeHero;
  stats: HomeStat[];
  clients: HomeSectionCopy;
  whatWeDo: HomeSectionCopy;
  industries: HomeSectionCopy;
  partners: HomeSectionCopy;
};

export type HomeSettingsResult = {
  status: "ok" | "empty" | "error";
  settings: HomeSettings;
  issues: HomeSettingsIssue[];
};

const text = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

const NO_SECTION: HomeSectionCopy = { eyebrow: null, title: null, description: null };

export const EMPTY_HOME_SETTINGS: HomeSettings = {
  hero: {
    headlineLead: null,
    headlineAccent: null,
    description: null,
    image: null,
    primaryCta: null,
    secondaryCta: null,
  },
  stats: [],
  clients: NO_SECTION,
  whatWeDo: NO_SECTION,
  industries: NO_SECTION,
  partners: NO_SECTION,
};

function toImage(raw: RawHomeHero, issues: HomeSettingsIssue[]): HomeImage | null {
  const src = text(raw.image?.node?.sourceUrl);
  if (!src) return null;
  if (!/^https?:\/\//i.test(src)) {
    issues.push({ field: "hero.image", kind: "invalid-image" });
    return null;
  }
  return { src, alt: text(raw.imageAlt) ?? text(raw.image?.node?.altText) ?? "" };
}

function toCta(
  label: string | null | undefined,
  url: string | null | undefined,
  field: string,
  issues: HomeSettingsIssue[],
): HomeCta | null {
  const l = text(label);
  const u = text(url);
  if (!l && !u) return null;
  if (!l) {
    issues.push({ field: `${field}Label`, kind: "missing" });
    return null;
  }
  if (!u) {
    issues.push({ field: `${field}Url`, kind: "missing" });
    return null;
  }
  const target = resolveMenuTarget(u);
  if (target.kind === "none") {
    issues.push({ field: `${field}Url`, kind: "invalid-url" });
    return null;
  }
  return { label: l, href: target.href };
}

function toStats(raw: readonly RawHomeStat[] | null | undefined, issues: HomeSettingsIssue[]): HomeStat[] {
  const out: HomeStat[] = [];
  (raw ?? []).forEach((row, i) => {
    const value = text(row?.value);
    const label = text(row?.label);
    if (!value && !label && !text(row?.unit)) return; // an empty repeater row is just empty
    if (!value) issues.push({ field: `stats[${i}].value`, kind: "missing" });
    if (!label) issues.push({ field: `stats[${i}].label`, kind: "missing" });
    if (value && label) out.push({ value, unit: text(row?.unit), label });
  });
  return out;
}

function toSection(raw: RawHomeSection | null | undefined): HomeSectionCopy {
  return { eyebrow: text(raw?.eyebrow), title: text(raw?.title), description: text(raw?.description) };
}

/** Pure mapping of one language's raw group. Exported for tests. */
export function toHomeSettings(raw: RawHomeLanguage | null | undefined): {
  settings: HomeSettings;
  issues: HomeSettingsIssue[];
} {
  const issues: HomeSettingsIssue[] = [];
  const hero = raw?.hero ?? {};
  return {
    issues,
    settings: {
      hero: {
        headlineLead: text(hero.headlineLead),
        headlineAccent: text(hero.headlineAccent),
        description: text(hero.description),
        image: toImage(hero, issues),
        primaryCta: toCta(hero.primaryLabel, hero.primaryUrl, "hero.primary", issues),
        secondaryCta: toCta(hero.secondaryLabel, hero.secondaryUrl, "hero.secondary", issues),
      },
      stats: toStats(raw?.stats, issues),
      clients: toSection(raw?.clientsSection),
      whatWeDo: toSection(raw?.whatWeDoSection),
      industries: toSection(raw?.industriesSection),
      partners: toSection(raw?.partnersSection),
    },
  };
}

const sectionFilled = (s: HomeSectionCopy) => Boolean(s.eyebrow || s.title || s.description);

export function hasHomeContent(s: HomeSettings): boolean {
  const h = s.hero;
  return Boolean(
    h.headlineLead ||
      h.headlineAccent ||
      h.description ||
      h.image ||
      h.primaryCta ||
      h.secondaryCta ||
      s.stats.length ||
      sectionFilled(s.clients) ||
      sectionFilled(s.whatWeDo) ||
      sectionFilled(s.industries) ||
      sectionFilled(s.partners),
  );
}

export function mapHomeSettings(raw: RawHomeSettings, locale: WpLocale): HomeSettingsResult {
  const { settings, issues } = toHomeSettings(locale === "ar" ? raw.ar : raw.en);
  return { status: hasHomeContent(settings) ? "ok" : "empty", settings, issues };
}

export async function loadHomeSettings(
  locale: WpLocale = "en",
  deps: { fetchSettings: typeof getHomeSettings } = { fetchSettings: getHomeSettings },
): Promise<HomeSettingsResult> {
  try {
    return mapHomeSettings(await deps.fetchSettings(), locale);
  } catch {
    return { status: "error", settings: EMPTY_HOME_SETTINGS, issues: [] };
  }
}

/* ------------------------------ Static fallback ----------------------------- */

/**
 * Approved fallback content (owner direction 2026-12-01: CMS first, static
 * fallback per field). Copy lives in `locales/<lang>.json` under
 * `HomeV1.fallback` (Figma Home AFTER 636:22565; Arabic from the accepted pre-CMS
 * copy 6ff680f^). The photo is the Figma Hero fill (636:22567), exported directly.
 * Sources (PM direction 2026-12-01: Figma is the only source): English copy is
 * the Figma AFTER text; Arabic is previously accepted pre-CMS copy only (Figma
 * has no Arabic), and is left empty where none exists (a listed translation gap).
 *
 * Stats: the Figma figures (636:22576) are a Preview-only fallback (owner
 * request to show them in the authorized Preview review). They are NOT client
 * approval for Production (CT-06, ledger CMS-H3): `previewStatsFallback` is
 * closed on Production and on unknown environments (lib/preview-content.ts).
 * English only; Figma has no Arabic figures and none are invented.
 */
export const HOME_PREVIEW_STATS_FALLBACK: readonly HomeStat[] = [
  { value: "22", unit: "yrs", label: "Operating in Oman since 2004" },
  { value: "68", unit: null, label: "Clients across six sectors" },
  { value: "400+", unit: null, label: "Omani agents ready to assist you" },
  { value: "6M+", unit: null, label: "Customer transactions a year" },
];

export function previewStatsFallback(locale: WpLocale, allowed: boolean = isPreviewContentAllowed()): HomeStat[] {
  return locale === "en" && allowed ? [...HOME_PREVIEW_STATS_FALLBACK] : [];
}

export const HOME_HERO_FALLBACK_IMAGE = "/assets/home-1/hero-workshop.webp";
const FALLBACK_CTA_HREF = "/contact";

export type HomeFallbackCopy = {
  hero: {
    headlineLead: string;
    headlineAccent: string;
    description: string;
    primaryLabel: string;
    secondaryLabel: string;
    imageAlt: string;
  };
  clients: { eyebrow: string; title: string; description: string };
  whatWeDo: { eyebrow: string; title: string; description: string };
  industries: { eyebrow: string; title: string; description: string };
  partners: { eyebrow: string; title: string; description: string };
};

/** Builds the fallback settings from the locale copy (empty strings stay omitted). */
export function toHomeFallback(copy: HomeFallbackCopy): HomeSettings {
  const cta = (label: string) => (text(label) ? { label: label.trim(), href: FALLBACK_CTA_HREF } : null);
  const section = (s: HomeFallbackCopy["clients"]): HomeSectionCopy => ({
    eyebrow: text(s.eyebrow),
    title: text(s.title),
    description: text(s.description),
  });
  return {
    hero: {
      headlineLead: text(copy.hero.headlineLead),
      headlineAccent: text(copy.hero.headlineAccent),
      description: text(copy.hero.description),
      image: { src: HOME_HERO_FALLBACK_IMAGE, alt: copy.hero.imageAlt.trim() },
      primaryCta: cta(copy.hero.primaryLabel),
      secondaryCta: cta(copy.hero.secondaryLabel),
    },
    stats: [],
    clients: section(copy.clients),
    whatWeDo: section(copy.whatWeDo),
    industries: section(copy.industries),
    partners: section(copy.partners),
  };
}

const sectionWithFallback = (cms: HomeSectionCopy, fb: HomeSectionCopy): HomeSectionCopy => ({
  eyebrow: cms.eyebrow ?? fb.eyebrow,
  title: cms.title ?? fb.title,
  description: cms.description ?? fb.description,
});

/**
 * Field-level merge: every CMS value wins; only a missing one takes the
 * fallback. Pairs that must read as one unit resolve together (the two
 * headline parts; each CTA's label + URL is already one object), so CMS and
 * fallback halves are never mixed. A list (stats) is replaced only when the
 * CMS has none, never merged.
 */
export function withHomeFallback(cms: HomeSettings, fb: HomeSettings): HomeSettings {
  const cmsHeadline = Boolean(cms.hero.headlineLead || cms.hero.headlineAccent);
  return {
    hero: {
      headlineLead: cmsHeadline ? cms.hero.headlineLead : fb.hero.headlineLead,
      headlineAccent: cmsHeadline ? cms.hero.headlineAccent : fb.hero.headlineAccent,
      description: cms.hero.description ?? fb.hero.description,
      image: cms.hero.image ?? fb.hero.image,
      primaryCta: cms.hero.primaryCta ?? fb.hero.primaryCta,
      secondaryCta: cms.hero.secondaryCta ?? fb.hero.secondaryCta,
    },
    stats: cms.stats.length > 0 ? cms.stats : fb.stats,
    clients: sectionWithFallback(cms.clients, fb.clients),
    whatWeDo: sectionWithFallback(cms.whatWeDo, fb.whatWeDo),
    industries: sectionWithFallback(cms.industries, fb.industries),
    partners: sectionWithFallback(cms.partners, fb.partners),
  };
}

/**
 * One request per render pass shared by the Hero and every section header
 * (React `cache`); the Next data cache behind `wpFetch` handles the rest.
 * `status` and `issues` still describe the CMS alone (the Hero exposes them as
 * `data-home-settings`); `settings` is the CMS content completed by the
 * approved fallback, also when the request failed.
 */
export const getHomeSettingsSafe = cache(async (locale: WpLocale = "en"): Promise<HomeSettingsResult> => {
  const [result, t] = await Promise.all([
    loadHomeSettings(locale),
    getTranslations({ locale, namespace: "HomeV1" }),
  ]);
  const fallback = toHomeFallback(t.raw("fallback") as HomeFallbackCopy);
  return {
    ...result,
    settings: withHomeFallback(result.settings, { ...fallback, stats: previewStatsFallback(locale) }),
  };
});
