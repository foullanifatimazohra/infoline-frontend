import { getHubs, getSolutions, type WpLocale } from "@/lib/wp/api";
import { resolveCmsImageSrc } from "@/lib/cms-html";
import { cleanText } from "@/lib/case-studies";
import { resolveIndustryHref, slugFromUri } from "@/lib/industries";
import { toFaqSection, type FaqSection } from "@/lib/hub-content";
import { isKnownPlaceholderMedia, resolveSolutionIcon, solutionFigmaIcon } from "@/lib/cms-placeholders";
import { isPreviewContentAllowed } from "@/lib/preview-content";
import type { HubButton, Hubs, Solution } from "@/lib/wp/types";
import enMessages from "@/locales/en.json";
import arMessages from "@/locales/ar.json";

/**
 * Server-side data for /[locale]/solutions (and the managed-branch detail
 * page's rail). Every CMS-managed value comes from WordPress (`solutions` + the
 * Solutions hub options); missing hub and service fields take the approved fallback
 * ("Static fallback" below), CMS values always win. What the approved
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

/**
 * Figma Solutions order (Solutions AFTER 636:18934 rail and service panels
 * 636:21781), by base slug.
 * Used only while the CMS sets no `menuOrder` on any record (WordPress then
 * serves newest first); as soon as one record has a `menuOrder`, the CMS order
 * is kept as served.
 */
export const APPROVED_SERVICE_ORDER = [
  "cx-operations",
  "cx-transformation",
  "quality-as-a-service",
  "training-as-a-service",
  "business-intelligence",
  "workforce-management",
  "technology-services",
  "hr-outsourcing",
  MANAGED_BRANCH_SLUG,
] as const;

/** Polylang copies carry a numeric suffix (`cx-operations-2`); the base slug identifies the service. */
export const baseSlug = (slug: string) => slug.replace(/-\d+$/, "");

/** Figma Home order ("What we do", Home AFTER 636:22628): differs from Solutions (Tech 6, HR 7, WFM 8). */
export const HOME_SERVICE_ORDER = [
  "cx-operations",
  "cx-transformation",
  "quality-as-a-service",
  "training-as-a-service",
  "business-intelligence",
  "technology-services",
  "hr-outsourcing",
  "workforce-management",
  MANAGED_BRANCH_SLUG,
] as const;

export function inApprovedOrderWhenUnset(items: Solution[], order: readonly string[] = APPROVED_SERVICE_ORDER): Solution[] {
  if (items.some((i) => i.menuOrder)) return items;
  const rank = (i: Solution) => {
    const r = order.indexOf(baseSlug(slugFromUri(i.uri)));
    return r === -1 ? order.length : r;
  };
  return items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => rank(a.item) - rank(b.item) || a.i - b.i)
    .map((x) => x.item);
}

export function toServices(
  items: Solution[],
  origin?: string | null,
  order: readonly string[] = APPROVED_SERVICE_ORDER,
): SolutionService[] {
  const ids = new Set<string>();
  return usableSolutions(inApprovedOrderWhenUnset(items, order)).map((item, index) => {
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

/* ------------------------------ Static fallback ----------------------------- */

/**
 * Approved fallback (owner direction 2026-12-01: CMS first, static fallback per
 * field). Copy: `SolutionsPage.fallback` (Figma service panels 636:21781 and
 * Solutions AFTER 636:18934; FAQ answers from the accepted pre-CMS copy, whose
 * questions are the Figma ones; Arabic from the accepted pre-CMS copy 33ad1c5^).
 * Sources (PM direction 2026-12-01: Figma is the only source): English copy is
 * the Figma AFTER text; Arabic is previously accepted pre-CMS copy only (Figma
 * has no Arabic), and is left empty where none exists (a listed translation gap).
 * Buttons go to /contact (no partner route exists).
 */
type SolutionsFallbackCopy = {
  hero: { titleLead: string; titleAccent: string; description: string; primaryLabel: string; secondaryLabel: string };
  services: Record<string, { headline: string; summary: string; ctaLabel: string }>;
  partnerCta: { heading: string; description: string; primaryLabel: string; secondaryLabel: string };
  faq: { heading: string; items: { question: string; answer: string }[] };
};

const FALLBACK_HREF = "/contact";
const SOLUTIONS_FALLBACK: Record<WpLocale, SolutionsFallbackCopy> = {
  en: enMessages.SolutionsPage.fallback as SolutionsFallbackCopy,
  ar: arMessages.SolutionsPage.fallback as SolutionsFallbackCopy,
};

const link = (label: string): HubLink | null => (cleanText(label) ? { label: label.trim(), href: FALLBACK_HREF } : null);

export function solutionsFallback(locale: WpLocale) {
  const copy = SOLUTIONS_FALLBACK[locale];
  return {
    hero: {
      titleLead: cleanText(copy.hero.titleLead),
      titleAccent: cleanText(copy.hero.titleAccent),
      description: cleanText(copy.hero.description),
      primary: link(copy.hero.primaryLabel),
      secondary: link(copy.hero.secondaryLabel),
    } satisfies SolutionsHero,
    partnerCta: {
      heading: copy.partnerCta.heading.trim(),
      description: cleanText(copy.partnerCta.description),
      primary: link(copy.partnerCta.primaryLabel),
      secondary: link(copy.partnerCta.secondaryLabel),
    } satisfies SolutionsPartnerCta,
    faq: { heading: cleanText(copy.faq.heading), items: copy.faq.items } satisfies FaqSection,
    services: copy.services,
  };
}

/** Per-field merge for one service, matched by base slug; CMS values always win. */
/**
 * Figma service-panel photos (636:21781, one `Rectangle 108` fill per panel,
 * exported directly from Figma), by base slug.
 */
const PANEL_PHOTO_SLUGS = new Set([
  "cx-operations",
  "cx-transformation",
  "quality-as-a-service",
  "training-as-a-service",
  "business-intelligence",
  "workforce-management",
  "technology-services",
  "hr-outsourcing",
  "managed-branch-retail",
]);
const panelPhoto = (slug: string) =>
  PANEL_PHOTO_SLUGS.has(slug) ? { src: `/assets/solutions/panels/${slug}.webp`, alt: "" } : null;

/**
 * The verified placeholder file (`Rectangle-108.png`, set on all eight service
 * records in the live CMS, 2026-12-01) counts as no photo, so the record takes
 * its Figma photo. Every other CMS photo is kept, even one reused by several
 * records (lib/cms-placeholders.ts).
 */
export function withoutPlaceholderPhotos(services: SolutionService[]): SolutionService[] {
  return services.map((s) => (s.image && isKnownPlaceholderMedia(s.image.src) ? { ...s, image: null } : s));
}

/**
 * Solutions catalogue only (Home keeps its own Figma icons, lib/home.ts): the shared
 * CMS placeholder icon becomes the service's Figma panel icon; any other icon wins.
 */
export function withSolutionIcons(services: SolutionService[]): SolutionService[] {
  return services.map((s) => ({ ...s, icon: resolveSolutionIcon(baseSlug(s.id), s.icon) }));
}

export function withServiceFallback(s: SolutionService, locale: WpLocale): SolutionService {
  const slug = baseSlug(s.id);
  const fb = SOLUTIONS_FALLBACK[locale].services[slug];
  const image = s.image ?? panelPhoto(slug);
  if (!fb) return { ...s, image };
  return {
    ...s,
    headline: s.headline ?? cleanText(fb.headline),
    summary: s.summary ?? cleanText(fb.summary),
    cta: s.cta ?? link(fb.ctaLabel),
    image,
  };
}

/**
 * Ninth service, Figma panel 636:22532 (icon 636:22538, copy 636:22542/22543, button
 * 636:22563, photo 636:22564). No Solution record exists for it in the CMS (2026-12-02),
 * so the catalogue linked to the standalone page instead of showing the panel. The
 * Figma copy is shown as a normal panel only for English in an authorised Preview
 * (not approved for Production); a CMS record, once published, always replaces it,
 * and Arabic (no Figma copy) keeps the link entry. The Figma chips of every panel are
 * the CX Operations set repeated, so none are applied here.
 */
const MANAGED_BRANCH_PANEL = {
  title: "Managed Branch & Retail Services",
  family: "Comprehensive Retail Solutions",
  headline: "Your branches, run as one managed operation.",
  summary:
    "People, operations, training, quality, workforce management, performance, governance and technology for branch and retail operations.",
  ctaLabel: "Talk to Our Team",
} as const;

export function withManagedBranchPanel(
  services: SolutionService[],
  locale: WpLocale,
  allowed: boolean = isPreviewContentAllowed(),
): SolutionService[] {
  if (locale !== "en" || !allowed || !services.length || services.some((s) => isManagedBranchId(s.id))) return services;
  return [
    ...services,
    {
      id: MANAGED_BRANCH_SLUG,
      number: pad(services.length + 1),
      title: MANAGED_BRANCH_PANEL.title,
      family: MANAGED_BRANCH_PANEL.family,
      headline: MANAGED_BRANCH_PANEL.headline,
      summary: MANAGED_BRANCH_PANEL.summary,
      body: [],
      tags: [],
      icon: solutionFigmaIcon(MANAGED_BRANCH_SLUG),
      image: panelPhoto(MANAGED_BRANCH_SLUG),
      cta: link(MANAGED_BRANCH_PANEL.ctaLabel),
    },
  ];
}

/** Hero resolves as a whole headline pair, like Home; other fields per field. */
function withHeroFallback(cms: SolutionsHero, fb: SolutionsHero): SolutionsHero {
  const cmsHeadline = Boolean(cms.titleLead || cms.titleAccent);
  return {
    titleLead: cmsHeadline ? cms.titleLead : fb.titleLead,
    titleAccent: cmsHeadline ? cms.titleAccent : fb.titleAccent,
    description: cms.description ?? fb.description,
    primary: cms.primary ?? fb.primary,
    secondary: cms.secondary ?? fb.secondary,
  };
}

/**
 * The live CMS still holds the superseded heading below (2026-12-01); Figma
 * Solutions AFTER (636:18980) says nine services. Only this exact string is
 * replaced, with the exact Figma wording; any other CMS heading (including an
 * edited version of this one) is kept as is.
 */
const STALE_CATALOGUE_HEADING = "Eight services, one operating model";
const FIGMA_CATALOGUE_HEADING = "Nine services, one operating model";

export function correctedCatalogueHeading(heading: string | null): string | null {
  return heading === STALE_CATALOGUE_HEADING ? FIGMA_CATALOGUE_HEADING : heading;
}

/**
 * Same rule for the intro: the live CMS value below (2026-12-01) differs from
 * Figma Solutions AFTER (636:18982) only in "eight" / "nine". Only this exact
 * string is replaced, with the exact Figma wording.
 */
const STALE_CATALOGUE_INTRO =
  "Infoline's service catalogue is built around eight modular services. Each can be delivered independently or combined into one operating model, with agreed measures, governance and accountability.";
const FIGMA_CATALOGUE_INTRO =
  "Infoline's service catalogue is built around nine modular services. Each can be delivered independently or combined into one operating model, with agreed measures, governance and accountability.";

export function correctedCatalogueIntro(intro: string | null): string | null {
  return intro === STALE_CATALOGUE_INTRO ? FIGMA_CATALOGUE_INTRO : intro;
}

export async function getSolutionsPageData(
  locale: WpLocale = "en",
  deps: { solutions: typeof getSolutions; hubs: typeof getHubs } = { solutions: getSolutions, hubs: getHubs },
): Promise<SolutionsPageData> {
  // Independent requests: a Hub failure must not hide the services and vice versa.
  const [list, hubs] = await Promise.allSettled([deps.solutions(locale), deps.hubs(locale)]);
  const hub = hubs.status === "fulfilled" ? hubs.value.solutions : null;
  const fb = solutionsFallback(locale);
  const base = {
    heading: correctedCatalogueHeading(cleanText(hub?.heading)),
    intro: correctedCatalogueIntro(cleanText(hub?.intro)),
    hero: withHeroFallback(toHero(hub), fb.hero),
    // Sections are replaced only when the CMS has none (no merged rows).
    partnerCta: toPartnerCta(hub) ?? fb.partnerCta,
    faq: toFaqSection(hub?.faq) ?? fb.faq,
  };

  if (list.status === "rejected") {
    return { status: "error", services: [], managedNumber: pad(1), managedPage: { services: [], number: pad(1) }, ...base };
  }
  const services = withManagedBranchPanel(
    withSolutionIcons(withoutPlaceholderPhotos(toServices(list.value.items))).map((s) => withServiceFallback(s, locale)),
    locale,
  );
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

/** Hero title + description for `<meta>`: CMS values first, then the approved fallback. */
export async function getSolutionsMeta(
  locale: WpLocale = "en",
): Promise<{ title: string | null; description: string | null }> {
  const fb = solutionsFallback(locale).hero;
  try {
    const hero = withHeroFallback(toHero((await getHubs(locale)).solutions), fb);
    return { title: heroTitle(hero), description: hero.description };
  } catch {
    return { title: heroTitle(fb), description: fb.description };
  }
}
