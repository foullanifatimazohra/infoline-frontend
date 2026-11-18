import { getIndustries, getSolutions, type WpLocale } from "@/lib/wp/api";
import { toSectors } from "@/lib/industries";
import { toServices } from "@/lib/solutions";

/**
 * Server-side data for the CMS-managed Homepage sections. It only re-shapes
 * what the Solutions and Industries loaders already return (same records, same
 * order, same slugs), so a Homepage link and the section it targets can never
 * disagree. Nothing falls back to static content: no records means no section.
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
    const items = toServices((await deps.solutions(locale)).items).map((s) => ({
      id: s.id,
      title: s.title,
      description: s.summary,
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
    const items = toSectors((await deps.industries(locale)).items).map((s) => ({
      id: s.id,
      title: s.title,
      description: s.summary,
      image: s.image?.src ?? null,
      icon: s.icon,
      href: `/industries#sec-${encodeURIComponent(s.id)}`,
    }));
    return { status: items.length ? "ok" : "empty", items };
  } catch {
    return { status: "error", items: [] };
  }
}
