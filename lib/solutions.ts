import { getHubs, getSolutions, type WpLocale } from "@/lib/wp/api";
import { resolveCmsImageSrc } from "@/lib/cms-html";
import { cleanText } from "@/lib/case-studies";
import { resolveIndustryHref, slugFromUri } from "@/lib/industries";
import type { Solution } from "@/lib/wp/types";

/**
 * Server-side data for /[locale]/solutions (and the managed-branch detail
 * page's rail). Every CMS-managed value comes from WordPress (`solutions` + the
 * Solutions hub options); there is no static content fallback. What the approved
 * design needs but the contract cannot express is listed in
 * docs/backend/solutions-cms-handoff.md.
 *
 * Field mapping (verified against the live schema, 2026-11-11):
 *   service title      <- title
 *   service number     <- position in CMS order (not a CMS field)
 *   summary line       <- solutionContent.heroSupportingDescription
 *   "what this covers" <- solutionContent.problemStatement (blank-line separated paragraphs)
 *   capability tags    <- solutionContent.services[].service
 *   icon               <- solutionContent.icon
 *   photo              <- featuredImage
 *   button             <- ctaLabel + ctaUrl
 *   catalogue heading  <- Solutions hub heading
 *   catalogue intro    <- Solutions hub intro
 */

export type SolutionService = {
  /** Stable anchor id (CMS slug); the hero index links to `#cat-<id>`. */
  id: string;
  /** Position in CMS order, zero-padded ("01"). Not a CMS field. */
  number: string;
  title: string;
  summary: string | null;
  body: string[];
  tags: string[];
  icon: string | null;
  image: { src: string; alt: string } | null;
  /** Both set, or neither: a button needs a label and a safe public destination. */
  cta: { label: string; href: string } | null;
};

export type SolutionsPageData = {
  /** `cms`: at least one solution. `empty`: CMS answered with none. `error`: CMS failed. */
  status: "cms" | "empty" | "error";
  services: SolutionService[];
  /** Number of the standalone Managed Branch entry that follows the CMS services. */
  managedNumber: string;
  /** Hub heading (catalogue title); null when the hub has none or its request failed. */
  heading: string | null;
  /** Hub intro (catalogue description); null likewise. */
  intro: string | null;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Drops records without a title; duplicates by URI are collapsed. CMS order is kept. */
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
      summary: cleanText(item.supportingDescription),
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

export async function getSolutionsPageData(
  locale: WpLocale = "en",
  deps: { solutions: typeof getSolutions; hubs: typeof getHubs } = { solutions: getSolutions, hubs: getHubs },
): Promise<SolutionsPageData> {
  // Independent requests: a Hub failure must not hide the services and vice versa.
  const [list, hubs] = await Promise.allSettled([deps.solutions(locale), deps.hubs(locale)]);
  const hub = hubs.status === "fulfilled" ? hubs.value.solutions : null;
  const base = { heading: cleanText(hub?.heading), intro: cleanText(hub?.intro) };

  if (list.status === "rejected") return { status: "error", services: [], managedNumber: pad(1), ...base };
  const services = toServices(list.value.items);
  return {
    status: services.length ? "cms" : "empty",
    services,
    managedNumber: pad(services.length + 1),
    ...base,
  };
}
