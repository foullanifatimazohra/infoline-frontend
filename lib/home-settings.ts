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

/**
 * Server-side Home Settings (ACF options page, EN `homePage` / AR `homePageAr`).
 * Covers the Hero (copy, image, CTAs), the stats rail and the eyebrow/title/
 * description of the Clients, What we do, Industries and Partners sections.
 *
 * There is NO static fallback: a field the CMS has not filled maps to `null`
 * (or an empty list) and the component omits that element. Arabic never borrows
 * English values. Why Trust, What Changes and Three Ways are not part of this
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

/**
 * One request per render pass shared by the Hero and every section header
 * (React `cache`); the Next data cache behind `wpFetch` handles the rest.
 */
export const getHomeSettingsSafe = cache((locale: WpLocale = "en") => loadHomeSettings(locale));
