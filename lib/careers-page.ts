import { cache } from "react";
import {
  getCareersPage,
  type RawAboutMedia,
  type RawCareersLanguage,
  type RawCareersPage,
  type RawCareersTitled,
  type WpLocale,
} from "@/lib/wp/api";
import { resolveMenuTarget } from "@/lib/menu-model";
import enMessages from "@/locales/en.json";
import arMessages from "@/locales/ar.json";

/**
 * Server-side Careers page content (ACF options page `careersSettings`, EN
 * `careersPage` / AR `careersPageAr`). Covers the editorial sections of the page:
 * Hero, Capability, Why join, Traits and the closing CTA. The vacancies table has
 * its own loader (`lib/careers-vacancies.ts`) and is not touched by this one.
 *
 * The CMS mapping has no static values: a field the CMS has not filled maps to
 * `null` (or an empty list). `getCareersPageSafe` then completes missing fields
 * from the approved fallback of the same language ("Static fallback" below); an
 * element is omitted only when neither has a value. Arabic never borrows English.
 *
 * `status` separates the situations the Content Team and Backend care about:
 * - `error`  the CMS request failed (nothing is known about content);
 * - `empty`  the CMS answered but no field of this language is filled;
 * - `ok`     at least one field is filled;
 * and `issues` lists per-field problems in otherwise usable content (a half-filled
 * row or CTA, a CTA URL that cannot be used, media that cannot be rendered).
 *
 * Contract shapes the design cannot use are documented in
 * docs/backend/careers-page-handoff.md.
 */

export type CareersImage = { src: string; alt: string };
export type CareersCta = { label: string; href: string };

export type CareersHero = {
  eyebrow: string | null;
  title: string | null;
  description: string | null;
  image: CareersImage | null;
};
/**
 * Capability figures. The contract's repeater is `{title, description}`; the
 * design shows a figure over a caption, so `title` is the figure and
 * `description` its caption (same reading as the About capability band).
 */
export type CareersFigure = { value: string; label: string };
export type CareersCapability = { heading: string | null; intro: string | null; items: CareersFigure[] };
export type CareersBenefit = { title: string; description: string | null; icon: CareersImage | null };
export type CareersWhyJoin = { heading: string | null; intro: string | null; benefits: CareersBenefit[] };
export type CareersTrait = { title: string; description: string | null };
export type CareersTraits = { heading: string | null; intro: string | null; items: CareersTrait[] };
export type CareersClosingCta = {
  heading: string | null;
  description: string | null;
  primary: CareersCta | null;
  secondary: CareersCta | null;
};

export type CareersPageContent = {
  hero: CareersHero;
  capability: CareersCapability;
  whyJoin: CareersWhyJoin;
  traits: CareersTraits;
  closingCta: CareersClosingCta;
};

export type CareersPageIssue = {
  /** Contract path in the English group naming, e.g. `closingCta.primaryUrl`, `whyJoin.benefits[2].icon`. */
  field: string;
  kind: "missing" | "invalid-url" | "invalid-image";
};

export type CareersPageResult = {
  status: "ok" | "empty" | "error";
  content: CareersPageContent;
  issues: CareersPageIssue[];
};

const text = (value: string | null | undefined): string | null => {
  const trimmed = value?.replace(/ /g, " ").trim();
  return trimmed ? trimmed : null;
};

/** Plain text of a field that may hold WYSIWYG HTML: tags are dropped, never rendered. */
const plain = (value: string | null | undefined): string | null =>
  text(
    value
      ?.replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&"),
  );

/** The host `next/image` is configured for (the CMS endpoint's). */
function cmsHost(): string | null {
  try {
    const endpoint = process.env.NEXT_PUBLIC_WPGRAPHQL_ENDPOINT;
    return endpoint ? new URL(endpoint).host.toLowerCase() : null;
  } catch {
    return null;
  }
}

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/** http(s) image on the CMS host (the only remote host `next/image` accepts). */
function toImage(media: RawAboutMedia | undefined, field: string, issues: CareersPageIssue[], altFallback = ""): CareersImage | null {
  const node = media?.node;
  const raw = text(node?.mediaItemUrl) ?? text(node?.sourceUrl);
  if (!node || !raw) return null;
  const url = parseUrl(raw);
  const mime = text(node.mimeType);
  const usable =
    url !== null &&
    (url.protocol === "https:" || url.protocol === "http:") &&
    url.host.toLowerCase() === cmsHost() &&
    (!mime || mime.startsWith("image/"));
  if (!url || !usable) {
    issues.push({ field, kind: "invalid-image" });
    return null;
  }
  return { src: url.href, alt: text(node.altText) ?? altFallback };
}

/** A button needs a label and a usable URL; a half-filled pair is reported and dropped. */
function toCta(
  label: string | null | undefined,
  url: string | null | undefined,
  field: string,
  issues: CareersPageIssue[],
): CareersCta | null {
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

/** Titled rows: a row without a title is reported; a fully empty row is just empty. */
function toTitled(raw: readonly RawCareersTitled[] | null | undefined, field: string, issues: CareersPageIssue[]): CareersTrait[] {
  const out: CareersTrait[] = [];
  (raw ?? []).forEach((row, i) => {
    const title = text(row?.title);
    const description = plain(row?.description);
    if (!title && !description) return;
    if (!title) {
      issues.push({ field: `${field}[${i}].title`, kind: "missing" });
      return;
    }
    out.push({ title, description });
  });
  return out;
}

export const EMPTY_CAREERS_PAGE: CareersPageContent = {
  hero: { eyebrow: null, title: null, description: null, image: null },
  capability: { heading: null, intro: null, items: [] },
  whyJoin: { heading: null, intro: null, benefits: [] },
  traits: { heading: null, intro: null, items: [] },
  closingCta: { heading: null, description: null, primary: null, secondary: null },
};

/** Pure mapping of one language's raw groups. Exported for tests. */
export function toCareersPage(raw: RawCareersLanguage | null | undefined): {
  content: CareersPageContent;
  issues: CareersPageIssue[];
} {
  const issues: CareersPageIssue[] = [];
  const hero = raw?.hero;
  const cap = raw?.capability;
  const why = raw?.whyJoin;
  const traits = raw?.traits;
  const cta = raw?.closingCta;

  const figures: CareersFigure[] = [];
  (cap?.items ?? []).forEach((row, i) => {
    const value = text(row?.title);
    const label = plain(row?.description);
    if (!value && !label) return;
    if (!value) issues.push({ field: `capability.items.title[${i}]`, kind: "missing" });
    if (!label) issues.push({ field: `capability.items.description[${i}]`, kind: "missing" });
    if (value && label) figures.push({ value, label });
  });

  const benefits: CareersBenefit[] = [];
  (why?.benefits ?? []).forEach((row, i) => {
    const title = text(row?.benefitTitle);
    const description = plain(row?.benefitDescription);
    const icon = toImage(row?.icon, `whyJoin.benefits[${i}].icon`, issues);
    if (!title && !description && !icon) return;
    if (!title) {
      issues.push({ field: `whyJoin.benefits[${i}].benefitTitle`, kind: "missing" });
      return;
    }
    if (!icon && !issues.some((x) => x.field === `whyJoin.benefits[${i}].icon`)) {
      issues.push({ field: `whyJoin.benefits[${i}].icon`, kind: "missing" });
    }
    benefits.push({ title, description, icon });
  });

  return {
    issues,
    content: {
      hero: {
        eyebrow: text(hero?.eyebrow),
        title: text(hero?.title),
        description: plain(hero?.description),
        image: toImage(hero?.image, "hero.image", issues),
      },
      capability: { heading: text(cap?.heading), intro: plain(cap?.intro), items: figures },
      whyJoin: { heading: text(why?.heading), intro: plain(why?.intro), benefits },
      traits: { heading: text(traits?.heading), intro: plain(traits?.intro), items: toTitled(traits?.items, "traits.items", issues) },
      closingCta: {
        heading: text(cta?.heading),
        description: plain(cta?.description),
        primary: toCta(cta?.primaryLabel, cta?.primaryUrl, "closingCta.primary", issues),
        secondary: toCta(cta?.secondaryLabel, cta?.secondaryUrl, "closingCta.secondary", issues),
      },
    },
  };
}

const filled = (c: CareersPageContent): boolean =>
  Boolean(
    c.hero.eyebrow ||
      c.hero.title ||
      c.hero.description ||
      c.hero.image ||
      c.capability.heading ||
      c.capability.intro ||
      c.capability.items.length ||
      c.whyJoin.heading ||
      c.whyJoin.intro ||
      c.whyJoin.benefits.length ||
      c.traits.heading ||
      c.traits.intro ||
      c.traits.items.length ||
      c.closingCta.heading ||
      c.closingCta.description ||
      c.closingCta.primary ||
      c.closingCta.secondary,
  );

export function mapCareersPage(raw: RawCareersPage, locale: WpLocale): CareersPageResult {
  const { content, issues } = toCareersPage(locale === "ar" ? raw.ar : raw.en);
  return { status: filled(content) ? "ok" : "empty", content, issues };
}

export async function loadCareersPage(
  locale: WpLocale = "en",
  deps: { fetchCareersPage: typeof getCareersPage } = { fetchCareersPage: getCareersPage },
): Promise<CareersPageResult> {
  try {
    return mapCareersPage(await deps.fetchCareersPage(), locale);
  } catch (error) {
    console.error("[cms] careers page unavailable; sections render without content", error);
    return { status: "error", content: EMPTY_CAREERS_PAGE, issues: [] };
  }
}

/**
 * One read per render pass shared by `generateMetadata` and the page (React
 * `cache`); the Next data cache behind `wpFetch` handles the rest.
 */
/* ------------------------------ Static fallback ----------------------------- */

/**
 * Approved fallback (owner direction 2026-12-01: CMS first, static fallback per
 * field). Copy: `CareersPage.fallback` (Figma Careers AFTER 636:21144; Arabic from
 * the accepted pre-CMS copy 2e09116^).
 * Sources (PM direction 2026-12-01: Figma is the only source): English copy is
 * the Figma AFTER text; Arabic is previously accepted pre-CMS copy only (Figma
 * has no Arabic), and is left empty where none exists (a listed translation gap).
 * Not covered: Capability (Omanisation statistics, awaiting approval) and the
 * Talent Network (PM-02). The closing CTA opens the application form.
 */
type CareersFallbackCopy = {
  hero: { eyebrow: string; title: string; description: string };
  whyJoin: { heading: string; intro: string; benefits: string[] };
  traits: { heading: string; items: string[] };
  closingCta: { heading: string; description: string; primaryLabel: string };
};

export function toCareersFallback(copy: CareersFallbackCopy): CareersPageContent {
  return {
    hero: { eyebrow: text(copy.hero.eyebrow), title: text(copy.hero.title), description: text(copy.hero.description), image: null },
    capability: EMPTY_CAREERS_PAGE.capability,
    whyJoin: {
      heading: text(copy.whyJoin.heading),
      intro: text(copy.whyJoin.intro),
      // Pre-CMS card icons, in order (public/assets/careers/learn/1-4.svg).
      benefits: copy.whyJoin.benefits
        .filter((b) => text(b))
        .map((title, i) => ({ title, description: null, icon: i < 4 ? { src: `/assets/careers/learn/${i + 1}.svg`, alt: "" } : null })),
    },
    traits: {
      heading: text(copy.traits.heading),
      intro: null,
      items: copy.traits.items.filter((t) => text(t)).map((title) => ({ title, description: null })),
    },
    closingCta: {
      heading: text(copy.closingCta.heading),
      description: text(copy.closingCta.description),
      primary: text(copy.closingCta.primaryLabel) ? { label: copy.closingCta.primaryLabel.trim(), href: "/contact?route=careers" } : null,
      secondary: null,
    },
  };
}

const CAREERS_FALLBACK: Record<WpLocale, CareersPageContent> = {
  en: toCareersFallback(enMessages.CareersPage.fallback as CareersFallbackCopy),
  ar: toCareersFallback(arMessages.CareersPage.fallback as CareersFallbackCopy),
};

export function careersFallback(locale: WpLocale): CareersPageContent {
  return CAREERS_FALLBACK[locale];
}

const pick = <T,>(cms: T[], fb: T[]): T[] => (cms.length > 0 ? cms : fb);

/** Field-level merge; lists are replaced only when the CMS has none (never merged). */
export function withCareersFallback(cms: CareersPageContent, fb: CareersPageContent): CareersPageContent {
  return {
    hero: {
      eyebrow: cms.hero.eyebrow ?? fb.hero.eyebrow,
      title: cms.hero.title ?? fb.hero.title,
      description: cms.hero.description ?? fb.hero.description,
      image: cms.hero.image ?? fb.hero.image,
    },
    capability: cms.capability,
    whyJoin: {
      heading: cms.whyJoin.heading ?? fb.whyJoin.heading,
      intro: cms.whyJoin.intro ?? fb.whyJoin.intro,
      benefits: pick(cms.whyJoin.benefits, fb.whyJoin.benefits),
    },
    traits: {
      heading: cms.traits.heading ?? fb.traits.heading,
      intro: cms.traits.intro ?? fb.traits.intro,
      items: pick(cms.traits.items, fb.traits.items),
    },
    closingCta: {
      heading: cms.closingCta.heading ?? fb.closingCta.heading,
      description: cms.closingCta.description ?? fb.closingCta.description,
      primary: cms.closingCta.primary ?? fb.closingCta.primary,
      secondary: cms.closingCta.secondary ?? fb.closingCta.secondary,
    },
  };
}

/** `status` / `issues` describe the CMS alone; `content` is completed by the fallback. */
export const getCareersPageSafe = cache(async (locale: WpLocale = "en") => {
  const result = await loadCareersPage(locale);
  return { ...result, content: withCareersFallback(result.content, careersFallback(locale)) };
});
