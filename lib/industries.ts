import { getHubs, getIndustries, type WpLocale } from "@/lib/wp/api";
import { resolveCmsImageSrc } from "@/lib/cms-html";
import { cleanText, resolveCtaHref } from "@/lib/case-studies";
import { toFaqSection, type FaqSection } from "@/lib/hub-content";
import type { Hubs, IndustryListItem } from "@/lib/wp/types";
import { isKnownMismatchedSectorPhoto, isPlaceholderText, knownMismatchedArabicSectorPhoto } from "@/lib/cms-placeholders";
import enMessages from "@/locales/en.json";
import arMessages from "@/locales/ar.json";

/**
 * Server-side data for /[locale]/industries. Every CMS-managed value on the page
 * comes from WordPress (`industries` + the Industries hub options); there is no
 * static content fallback. What the approved design needs but the contract cannot
 * express is listed in docs/backend/industries-cms-handoff.md.
 *
 * Field mapping (verified against the live schema, 2026-11-18):
 *   card title      <- title
 *   card number     <- position in the served order (menu_order ascending, see ORDER_BY_MENU_ORDER)
 *   card headline   <- industryCoreContent.industryHeadline
 *   sector icon     <- industryCoreContent.sectorIcon
 *   card summary    <- industryCoreContent.industryIntro
 *   card tags       <- industryCoreContent.procurementItems[].itemTitle
 *   card image      <- featuredImage (378x458 photo); own heroImage when absent
 *   card button     <- ctaLabel + ctaUrl
 *   hero paragraph  <- Industries hub intro
 *   sectors heading <- Industries hub heading
 *   hero headline   <- Industries hub hubHeadingLead + hubHeadingAccent
 *   "CX differs"    <- Industries hub differ
 *   FAQ             <- Industries hub faq
 *   closing band    <- Industries hub CTA group
 * Arabic reads only the Arabic hub group; English is never substituted.
 */

/* ------------------------------ Static fallback ----------------------------- */

/**
 * Approved fallback (owner direction 2026-12-01: CMS first, static fallback per
 * field). Copy: `IndustriesPage.fallback` (Figma Industries AFTER 636:23524;
 * Arabic from the accepted pre-CMS copy 33ad1c5^). Sector cards stay CMS
 * records; only an empty headline / button / photo takes the fallback, matched
 * by base slug. While no record has a `menuOrder`, the cards follow the Figma
 * order (01–06). Buttons go to /contact.
 * Sources (PM direction 2026-12-01: Figma is the only source): English copy is
 * the Figma AFTER text; Arabic is previously accepted pre-CMS copy only (Figma
 * has no Arabic), and is left empty where none exists (a listed translation gap).
 */
type IndustriesFallbackCopy = {
  hero: { headingLead: string; headingAccent: string; intro: string };
  differ: { heading: string; description: string };
  sectorsDescription: string;
  sectorsHeading: string;
  sectors: Record<string, { headline: string; ctaLabel: string }>;
  cta: { heading: string; description: string; label: string };
  faq: { heading: string; items: { question: string; answer: string }[] };
};

const INDUSTRIES_FALLBACK: Record<WpLocale, IndustriesFallbackCopy> = {
  en: enMessages.IndustriesPage.fallback as IndustriesFallbackCopy,
  ar: arMessages.IndustriesPage.fallback as IndustriesFallbackCopy,
};

export const APPROVED_SECTOR_ORDER = [
  "telecom-technology",
  "government-public-services",
  "banking-insurance-fintech",
  "utilities-energy-environment",
  "logistics-transport-tourism",
  "real-estate-commercial-consumer",
] as const;

const sectorBase = (slug: string) => slug.replace(/-\d+$/, "");

/** Exact slug first, then a suffixed copy of it (`-2`), then unknown records; served order breaks ties. */
export function inSectorOrderWhenUnset(items: IndustryListItem[]): IndustryListItem[] {
  if (items.some((i) => i.menuOrder)) return items;
  const order = APPROVED_SECTOR_ORDER as readonly string[];
  const rank = (i: IndustryListItem) => {
    const slug = slugFromUri(i.uri);
    const exact = order.indexOf(slug);
    if (exact !== -1) return exact;
    const base = order.indexOf(sectorBase(slug));
    return base === -1 ? order.length : base + 0.5;
  };
  return items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => rank(a.item) - rank(b.item) || a.i - b.i)
    .map((x) => x.item);
}

/** Figma Industries AFTER sector photos (`Rectangle 109` fills 636:23552–23757, exported directly from Figma). */
export function sectorPhoto(id: string, alt = ""): { src: string; alt: string } | null {
  const slug = sectorBase(id);
  return (APPROVED_SECTOR_ORDER as readonly string[]).includes(slug)
    ? { src: `/assets/industries/sectors/${slug}.webp`, alt }
    : null;
}

/**
 * Drops a sector photo only when it is the exact known non-Figma file of that
 * exact record (lib/cms-placeholders.ts); the Figma photo then fills in.
 */
export function withoutKnownMismatchedSectorPhotos(sectors: SectorCard[]): SectorCard[] {
  return sectors.map((s) => {
    if (!s.image) return s;
    // Arabic record carrying the verified DEMO file: the Figma photo of its counterpart.
    const arabic = knownMismatchedArabicSectorPhoto(s.id, s.image.src);
    if (arabic) return { ...s, image: sectorPhoto(arabic, s.title) };
    return isKnownMismatchedSectorPhoto(sectorBase(s.id), s.image.src) ? { ...s, image: null } : s;
  });
}

export function withSectorFallback(s: SectorCard, locale: WpLocale): SectorCard {
  const fb = INDUSTRIES_FALLBACK[locale].sectors[sectorBase(s.id)];
  // Alt text follows the CMS convention: the record title when the photo has none.
  const image = s.image ?? sectorPhoto(s.id, s.title);
  if (!fb) return { ...s, image };
  return {
    ...s,
    image,
    headline: s.headline ?? cleanText(fb.headline),
    cta: s.cta ?? (cleanText(fb.ctaLabel) ? { label: fb.ctaLabel.trim(), href: "/contact" } : null),
  };
}

export function industriesFallback(locale: WpLocale) {
  const c = INDUSTRIES_FALLBACK[locale];
  return {
    headingLead: cleanText(c.hero.headingLead),
    headingAccent: cleanText(c.hero.headingAccent),
    intro: cleanText(c.hero.intro),
    sectorsDescription: cleanText(c.sectorsDescription),
    sectorsHeading: cleanText(c.sectorsHeading),
    differ: { heading: cleanText(c.differ.heading), description: cleanText(c.differ.description), items: [] } satisfies IndustriesDiffer,
    // No approved heading (e.g. Arabic): no band.
    cta: cleanText(c.cta.heading)
      ? ({
          heading: c.cta.heading.trim(),
          description: cleanText(c.cta.description),
          button: cleanText(c.cta.label) ? { label: c.cta.label.trim(), href: "/contact" } : null,
        } satisfies IndustriesCta)
      : null,
    faq: { heading: cleanText(c.faq.heading), items: c.faq.items } satisfies FaqSection,
  };
}

export type SectorCard = {
  /** Stable anchor id (CMS slug); the card is `#sec-<id>`. */
  id: string;
  /** Position in CMS order, zero-padded ("01"). Not a CMS field. */
  number: string;
  title: string;
  /** Bold line under the title. */
  headline: string | null;
  /** Sector icon (colour mask); null when the CMS has none. */
  icon: string | null;
  summary: string | null;
  tags: string[];
  image: { src: string; alt: string } | null;
  /** Both set, or neither: a button needs a label and a safe public destination. */
  cta: { label: string; href: string } | null;
};

export type IndustriesDiffer = {
  heading: string | null;
  description: string | null;
  items: { title: string; description: string }[];
};

export type IndustriesCta = {
  heading: string;
  description: string | null;
  button: { label: string; href: string } | null;
};

export type IndustriesPageData = {
  /** `cms`: at least one industry. `empty`: CMS answered with none. `error`: CMS failed. */
  status: "cms" | "empty" | "error";
  sectors: SectorCard[];
  /** Hub intro (hero paragraph); null when the hub has none or its request failed. */
  intro: string | null;
  /** Hub heading (sectors section title); null likewise. */
  heading: string | null;
  /** Hero h1 segments (`hubHeadingLead` / `hubHeadingAccent`); null each when empty. */
  headingLead: string | null;
  headingAccent: string | null;
  /** Null when the CMS leaves the whole block empty. */
  differ: IndustriesDiffer | null;
  /** Omitted (null) without at least one complete question and answer. */
  faq: FaqSection | null;
  cta: IndustriesCta | null;
  /** Sectors section intro: no CMS field exists; the client-document copy (static). */
  sectorsDescription: string | null;
};

/** Origin of the configured CMS endpoint, or null. */
function cmsOrigin(): string | null {
  try {
    const endpoint = process.env.NEXT_PUBLIC_WPGRAPHQL_ENDPOINT;
    return endpoint ? new URL(endpoint).origin : null;
  } catch {
    return null;
  }
}

/**
 * A destination the public site can send visitors to: a safe http(s)/root path
 * (see `resolveCtaHref`), except an absolute URL on the CMS host itself, which
 * is the headless back end and not a public page.
 */
export function resolveIndustryHref(
  raw: string | null | undefined,
  origin: string | null = cmsOrigin(),
): string | null {
  const href = resolveCtaHref(raw);
  if (!href) return null;
  if (/^https?:/i.test(href)) {
    try {
      if (origin && new URL(href).origin === origin) return null;
    } catch {
      return null;
    }
  }
  return href;
}

/** Last path segment of a CMS uri, decoded (Arabic slugs are percent-encoded). */
export function slugFromUri(uri: string): string {
  const last = uri.split(/[?#]/)[0].split("/").filter(Boolean).pop() ?? "";
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

/** Drops records without a title; duplicates by URI are collapsed. The served (menu_order) order is kept. */
export function usableIndustries(items: IndustryListItem[]): IndustryListItem[] {
  const seen = new Set<string>();
  return items.filter((i) => {
    if (!i.title.trim() || seen.has(i.uri)) return false;
    seen.add(i.uri);
    return true;
  });
}

function toIcon(item: IndustryListItem): string | null {
  return item.icon?.src ? resolveCmsImageSrc(item.icon.src) : null;
}

function toImage(item: IndustryListItem, title: string): SectorCard["image"] {
  for (const media of [item.featuredImage, item.image]) {
    const src = media?.src ? resolveCmsImageSrc(media.src) : null;
    if (src) return { src, alt: cleanText(media?.alt) ?? title };
  }
  return null;
}

export function toSectors(items: IndustryListItem[], origin: string | null = cmsOrigin()): SectorCard[] {
  const ids = new Set<string>();
  return usableIndustries(inSectorOrderWhenUnset(items)).map((item, index) => {
    const title = item.title.trim();
    let id = slugFromUri(item.uri) || `industry-${item.databaseId || index + 1}`;
    if (ids.has(id)) id = `${id}-${item.databaseId || index + 1}`;
    ids.add(id);

    const label = cleanText(item.cta.label);
    const href = resolveIndustryHref(item.cta.url, origin);
    const tags = [...new Set(item.procurementTitles.map(cleanText).filter((t): t is string => !!t))];

    return {
      id,
      number: String(index + 1).padStart(2, "0"),
      title,
      headline: cleanText(item.headline),
      icon: toIcon(item),
      summary: cleanText(item.intro),
      tags,
      image: toImage(item, title),
      cta: label && href ? { label, href } : null,
    };
  });
}

export function toCta(
  hub: Hubs["industries"] | null | undefined,
  origin: string | null = cmsOrigin(),
): IndustriesCta | null {
  const heading = cleanText(hub?.ctaHeading);
  if (!heading) return null;
  const label = cleanText(hub?.label);
  const href = resolveIndustryHref(hub?.url, origin);
  return {
    heading,
    description: cleanText(hub?.description),
    button: label && href ? { label, href } : null,
  };
}

export function toDiffer(hub: Hubs["industries"] | null | undefined): IndustriesDiffer | null {
  if (!hub) return null;
  const heading = cleanText(hub.differ.heading);
  const description = cleanText(hub.differ.description);
  const items = hub.differ.items.flatMap((i) => {
    const title = cleanText(i.title);
    const text = cleanText(i.description);
    return title && text ? [{ title, description: text }] : [];
  });
  return heading || description || items.length ? { heading, description, items } : null;
}

export async function getIndustriesPageData(
  locale: WpLocale = "en",
  deps: { industries: typeof getIndustries; hubs: typeof getHubs } = {
    industries: getIndustries,
    hubs: getHubs,
  },
): Promise<IndustriesPageData> {
  // Independent requests: a Hub failure must not hide industries and vice versa.
  const [list, hubs] = await Promise.allSettled([deps.industries(locale), deps.hubs(locale)]);
  const hub = hubs.status === "fulfilled" ? hubs.value.industries : null;
  const fb = industriesFallback(locale);
  const lead = cleanText(hub?.headingLead);
  const accent = cleanText(hub?.headingAccent);
  const base = {
    intro: cleanText(hub?.intro) ?? fb.intro,
    // The live hub heading is the test value "BBB" (isPlaceholderText): treated as empty.
    heading: (isPlaceholderText(hub?.heading) ? null : cleanText(hub?.heading)) ?? fb.sectorsHeading,
    // The headline pair resolves together, never half CMS and half fallback.
    headingLead: lead || accent ? lead : fb.headingLead,
    headingAccent: lead || accent ? accent : fb.headingAccent,
    // Blocks are replaced only when the CMS has none (no merged rows).
    differ: toDiffer(hub) ?? fb.differ,
    faq: toFaqSection(hub?.faq) ?? fb.faq,
    cta: toCta(hub) ?? fb.cta,
    sectorsDescription: fb.sectorsDescription,
  };

  if (list.status === "rejected") return { status: "error", sectors: [], ...base };
  // CMS photos win, except the exact known non-Figma file of its exact record.
  const sectors = withoutKnownMismatchedSectorPhotos(toSectors(list.value.items)).map((s) => withSectorFallback(s, locale));
  return { status: sectors.length ? "cms" : "empty", sectors, ...base };
}

/** Hero headline as plain text (metadata title), from the CMS segments only. */
export function industriesHeadline(data: Pick<IndustriesPageData, "headingLead" | "headingAccent">): string | null {
  return [data.headingLead, data.headingAccent].filter(Boolean).join(" ") || null;
}

/**
 * Page title (hero lead + accent) and description (hub intro) for `<head>`: CMS values only;
 * null each when the hub has none or the CMS fails.
 */
export async function getIndustriesMeta(
  locale: WpLocale = "en",
): Promise<{ title: string | null; description: string | null }> {
  const fb = industriesFallback(locale);
  const fallback = { title: industriesHeadline(fb), description: fb.intro };
  try {
    const hub = (await getHubs(locale)).industries;
    const lead = cleanText(hub.headingLead);
    const accent = cleanText(hub.headingAccent);
    return {
      title: lead || accent ? industriesHeadline({ headingLead: lead, headingAccent: accent }) : fallback.title,
      description: cleanText(hub.intro) ?? fallback.description,
    };
  } catch {
    return fallback;
  }
}

/** Hub intro for `<meta name="description">`; null when the hub has none or the CMS fails. */
export async function getIndustriesIntro(locale: WpLocale = "en"): Promise<string | null> {
  return (await getIndustriesMeta(locale)).description;
}
