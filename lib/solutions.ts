import { getHubs, getSolutions, type WpLocale } from "@/lib/wp/api";
import { resolveCmsImageSrc } from "@/lib/cms-html";
import { cleanText } from "@/lib/case-studies";
import { resolveIndustryHref, slugFromUri } from "@/lib/industries";
import { toFaqSection, type FaqSection } from "@/lib/hub-content";
import type { HubButton, Hubs, Solution } from "@/lib/wp/types";

/**
 * Server-side data for /[locale]/solutions (and the managed-branch detail
 * page's rail). Every CMS-managed value comes from WordPress (`solutions` + the
 * Solutions hub options); there is no static content fallback. What the approved
 * design needs but the contract cannot express is listed in
 * docs/backend/solutions-cms-handoff.md.
 *
 * Field mapping (verified against the live schema, 2026-11-18):
 *   service title      <- title
 *   service number     <- position in the served order (menu_order ascending, see ORDER_BY_MENU_ORDER)
 *   service family     <- solutionContent.serviceFamily       (rail secondary line)
 *   card headline      <- solutionContent.serviceHeadline     (bold line under the title)
 *   summary line       <- solutionContent.serviceSummary
 *   "what this covers" <- solutionContent.problemStatement (blank-line separated paragraphs)
 *   capability tags    <- solutionContent.services[].service
 *   icon               <- solutionContent.icon
 *   photo              <- featuredImage
 *   button             <- ctaLabel + ctaUrl
 *   catalogue heading  <- Solutions hub heading
 *   catalogue intro    <- Solutions hub intro
 *   page hero          <- Solutions hub `hero` (titleLead/titleAccent/description/primary/secondary)
 *   partner CTA band   <- Solutions hub `partnerCta`
 *   FAQ                <- Solutions hub `faq`
 * Arabic reads only the Arabic hub group; English is never substituted.
 */

export type SolutionService = {
  /** Stable anchor id (CMS slug); the hero index links to `#cat-<id>`. */
  id: string;
  /** Position in CMS order, zero-padded ("01"). Not a CMS field. */
  number: string;
  title: string;
  /** Rail secondary line (e.g. "CX & BPO"). */
  family: string | null;
  /** Bold line under the title. */
  headline: string | null;
  summary: string | null;
  body: string[];
  tags: string[];
  icon: string | null;
  image: { src: string; alt: string } | null;
  /** Both set, or neither: a button needs a label and a safe public destination. */
  cta: { label: string; href: string } | null;
};

/** A button needs a label and a safe public destination (a CMS-host URL is not public). */
export type HubLink = { label: string; href: string };

export type SolutionsHero = {
  titleLead: string | null;
  titleAccent: string | null;
  description: string | null;
  primary: HubLink | null;
  secondary: HubLink | null;
};

export type SolutionsPartnerCta = {
  heading: string;
  description: string | null;
  primary: HubLink | null;
  secondary: HubLink | null;
};

export type SolutionsPageData = {
  /** `cms`: at least one solution. `empty`: CMS answered with none. `error`: CMS failed. */
  status: "cms" | "empty" | "error";
  services: SolutionService[];
  /**
   * Number of the standalone Managed Branch entry that follows the CMS services, or
   * `null` when the Content Team has published it as a Solution record (it is then
   * one of `services`, and no static entry is added).
   */
  managedNumber: string | null;
  /**
   * What the standalone Managed Branch page's rail lists: every service except the
   * CMS record that stands for that page, and the number of the page's own entry.
   */
  managedPage: { services: SolutionService[]; number: string };
  /** Hub heading (catalogue title); null when the hub has none or its request failed. */
  heading: string | null;
  /** Hub intro (catalogue description); null likewise. */
  intro: string | null;
  hero: SolutionsHero;
  /** Omitted (null) without a heading. */
  partnerCta: SolutionsPartnerCta | null;
  /** Omitted (null) without at least one complete question and answer. */
  faq: FaqSection | null;
};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The route of the existing standalone page. A Solution record whose slug is this
 * (or its Polylang copy, `<slug>-2`) IS that service: it renders in the catalogue
 * like every other record and the static entry steps aside.
 */
export const MANAGED_BRANCH_SLUG = "managed-branch-retail";

export function isManagedBranchId(id: string): boolean {
  return id === MANAGED_BRANCH_SLUG || new RegExp(`^${MANAGED_BRANCH_SLUG}-\\d+$`).test(id);
}

/** Drops records without a title; duplicates by URI are collapsed. The served (menu_order) order is kept. */
export function usableSolutions(items: Solution[]): Solution[] {
  const seen = new Set<string>();
  return items.filter((s) => {
    if (!s.title.trim() || seen.has(s.uri)) return false;
    seen.add(s.uri);
    return true;
  });
}

function toImage(item: Solution): SolutionService["image"] {
  const src = item.image?.src ? resolveCmsImageSrc(item.image.src) : null;
  return src ? { src, alt: cleanText(item.image?.alt) ?? "" } : null;
}

function toIcon(item: Solution): string | null {
  return item.icon?.src ? resolveCmsImageSrc(item.icon.src) : null;
}

export function toServices(items: Solution[], origin?: string | null): SolutionService[] {
  const ids = new Set<string>();
  return usableSolutions(items).map((item, index) => {
    const title = item.title.trim();
    let id = slugFromUri(item.uri) || `solution-${index + 1}`;
    if (ids.has(id)) id = `${id}-${index + 1}`;
    ids.add(id);

    const label = cleanText(item.cta.label);
    const href = resolveIndustryHref(item.cta.url, origin);

    return {
      id,
      number: pad(index + 1),
      title,
      family: cleanText(item.family),
      headline: cleanText(item.headline),
      summary: cleanText(item.summary),
      body: (cleanText(item.problemStatement) ?? "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
      tags: [...new Set(item.services.map(cleanText).filter((t): t is string => !!t))],
      icon: toIcon(item),
      image: toImage(item),
      cta: label && href ? { label, href } : null,
    };
  });
}

/** Label + public destination, or null. Both are required. */
export function toHubLink(button: HubButton | null | undefined, origin?: string | null): HubLink | null {
  const label = cleanText(button?.label);
  const href = resolveIndustryHref(button?.url, origin);
  return label && href ? { label, href } : null;
}

const EMPTY_HERO: SolutionsHero = { titleLead: null, titleAccent: null, description: null, primary: null, secondary: null };

export function toHero(hub: Hubs["solutions"] | null | undefined, origin?: string | null): SolutionsHero {
  if (!hub) return EMPTY_HERO;
  return {
    titleLead: cleanText(hub.hero.titleLead),
    titleAccent: cleanText(hub.hero.titleAccent),
    description: cleanText(hub.hero.description),
    primary: toHubLink(hub.hero.primary, origin),
    secondary: toHubLink(hub.hero.secondary, origin),
  };
}

export function toPartnerCta(hub: Hubs["solutions"] | null | undefined, origin?: string | null): SolutionsPartnerCta | null {
  const heading = cleanText(hub?.partnerCta.heading);
  if (!hub || !heading) return null;
  return {
    heading,
    description: cleanText(hub.partnerCta.description),
    primary: toHubLink(hub.partnerCta.primary, origin),
    secondary: toHubLink(hub.partnerCta.secondary, origin),
  };
}

/** Hero headline as plain text (metadata title), from the CMS segments only. */
export function heroTitle(hero: Pick<SolutionsHero, "titleLead" | "titleAccent">): string | null {
  return [hero.titleLead, hero.titleAccent].filter(Boolean).join(" ") || null;
}

export async function getSolutionsPageData(
  locale: WpLocale = "en",
  deps: { solutions: typeof getSolutions; hubs: typeof getHubs } = { solutions: getSolutions, hubs: getHubs },
): Promise<SolutionsPageData> {
  // Independent requests: a Hub failure must not hide the services and vice versa.
  const [list, hubs] = await Promise.allSettled([deps.solutions(locale), deps.hubs(locale)]);
  const hub = hubs.status === "fulfilled" ? hubs.value.solutions : null;
  const base = {
    heading: cleanText(hub?.heading),
    intro: cleanText(hub?.intro),
    hero: toHero(hub),
    partnerCta: toPartnerCta(hub),
    faq: toFaqSection(hub?.faq),
  };

  if (list.status === "rejected") {
    return { status: "error", services: [], managedNumber: pad(1), managedPage: { services: [], number: pad(1) }, ...base };
  }
  const services = toServices(list.value.items);
  const inCms = services.some((s) => isManagedBranchId(s.id));
  const rail = services.filter((s) => !isManagedBranchId(s.id));
  return {
    status: services.length ? "cms" : "empty",
    services,
    managedNumber: inCms ? null : pad(services.length + 1),
    managedPage: { services: rail, number: pad(rail.length + 1) },
    ...base,
  };
}

/** Hero title + description for `<meta>`: CMS values only; null when the hub has none or fails. */
export async function getSolutionsMeta(
  locale: WpLocale = "en",
): Promise<{ title: string | null; description: string | null }> {
  try {
    const hero = toHero((await getHubs(locale)).solutions);
    return { title: heroTitle(hero), description: hero.description };
  } catch {
    return { title: null, description: null };
  }
}
