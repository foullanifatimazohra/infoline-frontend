import { getHubs, getIndustries, type WpLocale } from "@/lib/wp/api";
import { resolveCmsImageSrc } from "@/lib/cms-html";
import { cleanText, resolveCtaHref } from "@/lib/case-studies";
import { toFaqSection, type FaqSection } from "@/lib/hub-content";
import type { Hubs, IndustryListItem } from "@/lib/wp/types";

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
  return usableIndustries(items).map((item, index) => {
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
  const base = {
    intro: cleanText(hub?.intro),
    heading: cleanText(hub?.heading),
    headingLead: cleanText(hub?.headingLead),
    headingAccent: cleanText(hub?.headingAccent),
    differ: toDiffer(hub),
    faq: toFaqSection(hub?.faq),
    cta: toCta(hub),
  };

  if (list.status === "rejected") return { status: "error", sectors: [], ...base };
  const sectors = toSectors(list.value.items);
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
  try {
    const hub = (await getHubs(locale)).industries;
    return {
      title: industriesHeadline({ headingLead: cleanText(hub.headingLead), headingAccent: cleanText(hub.headingAccent) }),
      description: cleanText(hub.intro),
    };
  } catch {
    return { title: null, description: null };
  }
}

/** Hub intro for `<meta name="description">`; null when the hub has none or the CMS fails. */
export async function getIndustriesIntro(locale: WpLocale = "en"): Promise<string | null> {
  return (await getIndustriesMeta(locale)).description;
}
