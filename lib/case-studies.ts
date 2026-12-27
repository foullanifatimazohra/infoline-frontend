import { getCaseStudies, getHubs, type WpLocale } from "@/lib/wp/api";
import { routing } from "@/i18n/routing";
import { resolveCmsHref } from "@/lib/cms-html";
import { isRoutableInternalPath } from "@/lib/routes";
import type { CaseStudy, Hubs } from "@/lib/wp/types";
import { isPlaceholderText } from "@/lib/cms-placeholders";
import enMessages from "@/locales/en.json";
import arMessages from "@/locales/ar.json";

/**
 * Hero headline fallback (owner direction 2026-12-01): the accepted pre-CMS
 * headline (33ad1c5^), used while the hub has no usable headline. The live hub
 * holds the test value "AAA", which `isPlaceholderText` treats as empty.
 */
const HEADLINE_FALLBACK: Record<WpLocale, { headingLead: string; headingAccent: string }> = {
  en: enMessages.CaseStudiesPage.fallback,
  ar: arMessages.CaseStudiesPage.fallback,
};

function heroHeadline(hub: Hubs["caseStudies"] | null | undefined, locale: WpLocale) {
  const lead = isPlaceholderText(hub?.heading) ? null : cleanText(hub?.heading);
  const accent = isPlaceholderText(hub?.headingAccent) ? null : cleanText(hub?.headingAccent);
  if (lead || accent) return { headingLead: lead, headingAccent: accent };
  const fb = HEADLINE_FALLBACK[locale];
  return { headingLead: cleanText(fb.headingLead), headingAccent: cleanText(fb.headingAccent) };
}
/**
 * Server-side data for /[locale]/case-studies. Every value shown on the page
 * comes from WordPress (`caseStudies` + the Case Studies hub options); there is
 * no static content fallback. What the approved design needs but the contract
 * cannot express is listed in docs/backend/case-studies-cms-handoff.md.
 */

export type CaseStudyResult = {
  value: string;
  text: string;
  /** The design's blue unit word ("Points", "Months"); null when the CMS has none. */
  unit: string | null;
};

/** A labelled step of the approach (`approachRows`). */
export type CaseStudyApproachRow = { label: string | null; text: string };

export type CaseStudyChapter = {
  /** Position in CMS order, zero-padded ("01"). Not a CMS field. */
  number: string;
  title: string;
  /** First related service (the design's "Service line" / tag). */
  serviceLine: string | null;
  client: string | null;
  scale: string | null;
  challenge: string | null;
  /** One entry per non-empty line of the CMS `approach` text (used when there are no rows). */
  approach: string[];
  /** Structured approach rows; they replace the plain `approach` lines when present. */
  approachRows: CaseStudyApproachRow[];
  results: CaseStudyResult[];
  quote: { text: string; attribution: string | null } | null;
};

export type HeroMovement = { value: string; title: string; subtitle: string | null };

export type CaseStudiesCta = {
  heading: string;
  description: string | null;
  /** Both set, or neither: a button needs a label and a safe destination. */
  button: { label: string; href: string } | null;
};

export type CaseStudiesPageData = {
  /** `cms`: at least one case study. `empty`: CMS answered with none. `error`: CMS failed. */
  status: "cms" | "empty" | "error";
  chapters: CaseStudyChapter[];
  /** Hero h1 runs (hub `hubHeading` + `hubHeadingAccent`); each dropped alone when empty. */
  headingLead: string | null;
  headingAccent: string | null;
  /** Headline-movement rows for the hero panel (design shows three). */
  movement: HeroMovement[];
  /** Hub intro paragraph; null when the hub has none (or the hub request failed). */
  intro: string | null;
  cta: CaseStudiesCta | null;
};

/** The design's hero panel lists three numbers. */
export const MAX_MOVEMENT_ROWS = 3;

/**
 * Content templates that were never filled in (`[RESULT: 00%]`, `[CLIENT NAME]`,
 * `[النتيجة: -00٪]`) are the whole value wrapped in square brackets. They are
 * treated as empty so they never reach the public page; real content is kept.
 */
export function cleanText(value: string | null | undefined): string | null {
  const text = value?.replace(/ /g, " ").trim();
  if (!text || /^\[[^\]]*\]$/.test(text)) return null;
  return text;
}

const reportedDestinations = new Set<string>();

/** One leading locale segment (`/en`, `/ar`), for every locale in i18n/routing.ts. */
const LOCALE_PREFIX = new RegExp(`^/(?:${routing.locales.join("|")})(?=/|$|[?#])`);

/** Validates a CMS destination for the router's locale-aware Link; null when unusable. */
export function resolveCtaHref(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const link = resolveCmsHref(raw, "en");
  if (!link) return null;
  if (link.kind === "internal") {
    // The router adds the active locale's prefix itself; a CMS path must not double it.
    const href = link.href.replace(LOCALE_PREFIX, "") || "/";
    // A well-formed path to a page this site does not serve (e.g. `/solutions/<pillar>/`)
    // would land on the soft-404: drop it and log once for the Content Team.
    if (!isRoutableInternalPath(href)) {
      if (!reportedDestinations.has(href)) {
        reportedDestinations.add(href);
        console.warn(`[cms] CTA destination "${href}" is not a page on this site; button hidden. Content Team: correct the link.`);
      }
      return null;
    }
    return href;
  }
  return link.href;
}

function toChapter(cs: CaseStudy, index: number): CaseStudyChapter {
  const attribution = [cs.quote.name, cs.quote.title, cs.quote.organisation]
    .map(cleanText)
    .filter((part): part is string => !!part)
    .join(", ");
  const quoteText = cleanText(cs.quote.text);

  return {
    number: String(index + 1).padStart(2, "0"),
    title: cs.title.trim(),
    serviceLine: cleanText(cs.relatedServices[0]?.title),
    client: cleanText(cs.clientName),
    scale: cleanText(cs.scale),
    challenge: cleanText(cs.challenge),
    approach: (cleanText(cs.approach) ?? "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean),
    approachRows: cs.approachRows.flatMap((row) => {
      const text = cleanText(row.text);
      return text ? [{ label: cleanText(row.label), text }] : [];
    }),
    // A result is a headline number (`after`) with its description (`measure`) and an
    // optional unit word. `before` has no slot in the design and is not shown.
    results: cs.results.flatMap((r) => {
      const value = cleanText(r.after);
      const text = cleanText(r.measure);
      return value && text ? [{ value, text, unit: cleanText(r.unit) }] : [];
    }),
    quote: quoteText ? { text: quoteText, attribution: attribution || null } : null,
  };
}

export function toHeroMovement(items: CaseStudy[]): HeroMovement[] {
  return items
    .flatMap((cs) => {
      const value = cleanText(cs.featuredResult);
      const title = cleanText(cs.resultMetric);
      return value && title
        ? [{ value, title, subtitle: cleanText(cs.relatedServices[0]?.title) }]
        : [];
    })
    .slice(0, MAX_MOVEMENT_ROWS);
}

export function toCta(hub: Hubs["caseStudies"] | null | undefined): CaseStudiesCta | null {
  const heading = cleanText(hub?.ctaHeading);
  if (!heading) return null;
  const label = cleanText(hub?.label);
  const href = resolveCtaHref(hub?.url);
  return {
    heading,
    description: cleanText(hub?.description),
    button: label && href ? { label, href } : null,
  };
}

/** Drops records without a title; duplicates by URI are collapsed. CMS order is kept. */
export function usableCaseStudies(items: CaseStudy[]): CaseStudy[] {
  const seen = new Set<string>();
  return items.filter((cs) => {
    if (!cs.title.trim() || seen.has(cs.uri)) return false;
    seen.add(cs.uri);
    return true;
  });
}

export function toChapters(items: CaseStudy[]): CaseStudyChapter[] {
  return usableCaseStudies(items).map(toChapter);
}

export async function getCaseStudiesPageData(
  locale: WpLocale = "en",
  deps: { caseStudies: typeof getCaseStudies; hubs: typeof getHubs } = {
    caseStudies: getCaseStudies,
    hubs: getHubs,
  },
): Promise<CaseStudiesPageData> {
  // Independent requests: a Hub failure must not hide case studies and vice versa.
  const [list, hubs] = await Promise.allSettled([deps.caseStudies(locale), deps.hubs(locale)]);
  const hub = hubs.status === "fulfilled" ? hubs.value.caseStudies : null;
  const base = {
    ...heroHeadline(hub, locale),
    intro: cleanText(hub?.intro),
    cta: toCta(hub),
  };

  if (list.status === "rejected") {
    return { status: "error", chapters: [], movement: [], ...base };
  }
  const usable = usableCaseStudies(list.value.items);
  const chapters = usable.map(toChapter);
  return {
    status: chapters.length ? "cms" : "empty",
    chapters,
    movement: toHeroMovement(usable),
    ...base,
  };
}

/** The hero headline as one string (title / metadata); null when both runs are empty. */
export function caseStudiesHeadline(data: Pick<CaseStudiesPageData, "headingLead" | "headingAccent">): string | null {
  return [data.headingLead, data.headingAccent].filter(Boolean).join(" ") || null;
}

/** Hub headline and intro for the page metadata; nulls when the hub has none or the CMS fails. */
export async function getCaseStudiesMeta(
  locale: WpLocale = "en",
): Promise<{ headline: string | null; intro: string | null }> {
  try {
    const hub = (await getHubs(locale)).caseStudies;
    return { headline: caseStudiesHeadline(heroHeadline(hub, locale)), intro: cleanText(hub.intro) };
  } catch {
    return { headline: caseStudiesHeadline(heroHeadline(null, locale)), intro: null };
  }
}
