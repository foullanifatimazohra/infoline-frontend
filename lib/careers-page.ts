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

/**
 * Server-side Careers page content (ACF options page `careersSettings`, EN
 * `careersPage` / AR `careersPageAr`). Covers the editorial sections of the page:
 * Hero, Capability, Why join, Traits and the closing CTA. The vacancies table has
 * its own loader (`lib/careers-vacancies.ts`) and is not touched by this one.
 *
 * There is NO static fallback: a field the CMS has not filled maps to `null`
 * (or an empty list) and the component omits that element. Arabic never borrows
 * English values. Section frames and decoration always render.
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
export const getCareersPageSafe = cache((locale: WpLocale = "en") => loadCareersPage(locale));
