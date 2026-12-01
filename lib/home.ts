import { getIndustries, getSolutions, type WpLocale } from "@/lib/wp/api";
import { sectorPhoto, toSectors, withoutKnownMismatchedSectorPhotos } from "@/lib/industries";
import { HOME_SERVICE_ORDER, baseSlug, toServices } from "@/lib/solutions";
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
  /** CMS `sectorIcon` (colour mask); null renders the neutral glyph. */
  icon: string | null;
  /** `/industries#sec-<slug>`: the sector card the Industries page renders for this record. */
  href: string;
};

export type HomeList<T> = {
  /** `ok`: at least one record. `empty`: CMS answered with none. `error`: CMS failed. */
  status: "ok" | "empty" | "error";
  items: T[];
};

export async function getHomeCapabilities(
  locale: WpLocale = "en",
  deps: { solutions: typeof getSolutions } = { solutions: getSolutions },
): Promise<HomeList<HomeCapability>> {
  try {
    const items = toServices((await deps.solutions(locale)).items, undefined, HOME_SERVICE_ORDER).map((s) => ({
      id: s.id,
      title: s.title,
      description: s.summary ?? (CAPABILITY_PROMISES[locale][baseSlug(s.id)] || null),
      icon: s.icon,
      href: `/solutions#cat-${encodeURIComponent(s.id)}`,
    }));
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
    const items = withoutKnownMismatchedSectorPhotos(toSectors((await deps.industries(locale)).items)).map((s) => ({
      id: s.id,
      title: s.title,
      description: s.summary,
      image: s.image?.src ?? sectorPhoto(s.id)?.src ?? null,
      icon: s.icon,
      href: `/industries#sec-${encodeURIComponent(s.id)}`,
    }));
    return { status: items.length ? "ok" : "empty", items };
  } catch {
    return { status: "error", items: [] };
  }
}
