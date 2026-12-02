import { getIndustries, getSolutions, type WpLocale } from "@/lib/wp/api";
import { resolveServiceIcon } from "@/lib/cms-placeholders";
import {
  sectorCollapsedFocusX,
  sectorFigmaIcon,
  sectorPhoto,
  toSectors,
  withoutKnownMismatchedSectorPhotos,
} from "@/lib/industries";
import { HOME_SERVICE_ORDER, MANAGED_BRANCH_SLUG, baseSlug, isManagedBranchId, toServices } from "@/lib/solutions";
import { isPreviewContentAllowed } from "@/lib/preview-content";
import enMessages from "@/locales/en.json";
import arMessages from "@/locales/ar.json";

/**
 * One-line promise per capability when the CMS record has no summary (owner
 * direction 2026-12-01). Figma Home AFTER "What we do" cards (636:22628), EN;
 * no accepted Arabic exists yet. Keyed by base slug.
 */
const CAPABILITY_PROMISES: Record<WpLocale, Record<string, string>> = {
  en: enMessages.HomeV1.fallback.capabilities,
  ar: arMessages.HomeV1.fallback.capabilities,
};

/**
 * Server-side data for the CMS-managed Homepage sections. It only re-shapes
 * what the Solutions and Industries loaders already return (same records, same
 * order, same slugs), so a Homepage link and the section it targets can never
 * disagree. No records means no section; a record without a summary takes its
 * approved one-line promise (CAPABILITY_PROMISES).
 *
 * Hero copy/CTAs/stats and the section headings come from lib/home-settings.ts.
 * Not CMS-driven (no contract yet): Why Trust, What Changes and Three Ways.
 * Partners logos come from lib/clients.ts (docs/backend/clients-partners-handoff.md).
 */

export type HomeCapability = {
  id: string;
  title: string;
  description: string | null;
  icon: string | null;
  /** `/solutions#cat-<slug>`: the catalogue entry the Solutions page renders for this record. */
  href: string;
};

export type HomeIndustry = {
  id: string;
  title: string;
  description: string | null;
  image: string | null;
  /** CMS `sectorIcon` (colour mask); null renders the Figma icon or the neutral glyph. */
  icon: string | null;
  /** Approved Figma icon (colour baked in), used only while the CMS has no icon; null for unapproved records. */
  figmaIcon: string | null;
  /** Collapsed-pill crop (object-position x, %) of the approved Figma photo; null keeps the centre. */
  collapsedFocusX: number | null;
  /** `/industries#sec-<slug>`: the sector card the Industries page renders for this record. */
  href: string;
};

export type HomeList<T> = {
  /** `ok`: at least one record. `empty`: CMS answered with none. `error`: CMS failed. */
  status: "ok" | "empty" | "error";
  items: T[];
};

/**
 * Ninth Home capability, Figma Home AFTER 636:22712 (icon folder-git-2, title
 * "Managed Branch & Retail", one-line promise). The CMS has no Managed Branch &
 * Retail record yet and the service is not approved for publication, so, like the
 * Solutions ninth panel (withManagedBranchPanel), it is shown only for English
 * when isPreviewContentAllowed() (Vercel preview / development, local). Closed on
 * Production, unknown hosts and self-hosted production builds. A published CMS
 * record always replaces it (no duplicate); it links to the catalogue entry the
 * Solutions page renders under the same gate. No Arabic copy exists, so none is shown.
 */
const MANAGED_BRANCH_HOME = {
  title: "Managed Branch & Retail",
  description: "Your branches, run as one managed operation.",
} as const;

export function withManagedBranchCapability(
  items: HomeCapability[],
  locale: WpLocale,
  allowed: boolean = isPreviewContentAllowed(),
): HomeCapability[] {
  if (locale !== "en" || !allowed || !items.length || items.some((c) => isManagedBranchId(c.id))) return items;
  return [
    ...items,
    {
      id: MANAGED_BRANCH_SLUG,
      title: MANAGED_BRANCH_HOME.title,
      description: MANAGED_BRANCH_HOME.description,
      icon: "/assets/home-1/services/managed-branch-retail.svg", // Figma folder-git-2 (636:22714), identical export
      href: `/solutions#cat-${MANAGED_BRANCH_SLUG}`,
    },
  ];
}

export async function getHomeCapabilities(
  locale: WpLocale = "en",
  deps: { solutions: typeof getSolutions } = { solutions: getSolutions },
): Promise<HomeList<HomeCapability>> {
  try {
    const items = withManagedBranchCapability(
      toServices((await deps.solutions(locale)).items, undefined, HOME_SERVICE_ORDER).map((s) => ({
        id: s.id,
        title: s.title,
        description: s.summary ?? (CAPABILITY_PROMISES[locale][baseSlug(s.id)] || null),
        icon: resolveServiceIcon(baseSlug(s.id), s.icon),
        href: `/solutions#cat-${encodeURIComponent(s.id)}`,
      })),
      locale,
    );
    return { status: items.length ? "ok" : "empty", items };
  } catch {
    return { status: "error", items: [] };
  }
}

export async function getHomeIndustries(
  locale: WpLocale = "en",
  deps: { industries: typeof getIndustries } = { industries: getIndustries },
): Promise<HomeList<HomeIndustry>> {
  try {
    const items = withoutKnownMismatchedSectorPhotos(toSectors((await deps.industries(locale)).items)).map((s) => {
      const image = s.image?.src ?? sectorPhoto(s.id)?.src ?? null;
      return {
        id: s.id,
        title: s.title,
        description: s.summary,
        image,
        icon: s.icon,
        figmaIcon: s.icon ? null : sectorFigmaIcon(s.id),
        collapsedFocusX: sectorCollapsedFocusX(s.id, image),
        href: `/industries#sec-${encodeURIComponent(s.id)}`,
      };
    });
    return { status: items.length ? "ok" : "empty", items };
  } catch {
    return { status: "error", items: [] };
  }
}
