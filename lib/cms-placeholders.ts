/**
 * Narrowly scoped checks for CMS test data published on the live site
 * (verified 2026-12-01). Both are exact or structural, never word lists, so a
 * legitimate editorial value cannot match, and a real CMS value entered later
 * takes precedence automatically.
 *
 * - `isPlaceholderText`: one letter repeated three or more times ("AAA",
 *   "BBB"). No real heading has this shape. Used only for the hub headings that
 *   hold such test values (Industries sectors heading, Case Studies headline).
 * - `isKnownPlaceholderMedia`: the exact media files verified as placeholders.
 *   Only `Rectangle-108.png`, set as the featured image of all eight service
 *   records. Any other CMS photo, including one a future editor reuses on
 *   several records, is kept.
 *
 * Numbered copies of records are never filtered by pattern: a copy with
 * identical content cannot be told apart safely from a legitimate numbered
 * series. The one verified published test record ("Banking Insurance & Fintech 2")
 * is excluded by its exact identity instead (`isKnownTestSectorRecord` below).
 */
export function isPlaceholderText(value: string | null | undefined): boolean {
  return /^(\p{L})\1{2,}$/u.test((value ?? "").trim());
}

const KNOWN_PLACEHOLDER_MEDIA = ["/wp-content/uploads/2026/09/Rectangle-108.png"];

export function isKnownPlaceholderMedia(src: string | null | undefined): boolean {
  if (!src) return false;
  let path: string;
  try {
    path = new URL(src, "https://placeholder.invalid").pathname;
  } catch {
    return false;
  }
  return KNOWN_PLACEHOLDER_MEDIA.includes(path);
}

/**
 * Exact (record, file) pairs verified on the live CMS on 2026-12-01 as photos
 * that are not the approved Figma sector photo (Figma Industries AFTER
 * `Rectangle 109` fills 636:23552–23757). The key is the record's base slug, the
 * value the exact CMS file. A record shows its Figma photo only while it still
 * carries that exact file: any other file, a different record using one of
 * these files, or a photo an editor chooses later is kept untouched. Reuse of a
 * file by several records is not a reason to replace it.
 */
const MISMATCHED_SECTOR_PHOTOS: Record<string, string> = {
  "telecom-technology": "/wp-content/uploads/2026/09/Rectangle-109.png",
  "government-public-services": "/wp-content/uploads/2026/09/Rectangle-109-1.png",
  "banking-insurance-fintech": "/wp-content/uploads/2026/09/Rectangle-109-2.png",
  "utilities-energy-environment": "/wp-content/uploads/2026/09/Rectangle-109-3.png",
  "logistics-transport-tourism": "/wp-content/uploads/2026/09/Rectangle-109-4.png",
  "real-estate-commercial-consumer": "/wp-content/uploads/2026/09/Rectangle-109-4.png",
};

function mediaPath(src: string): string | null {
  try {
    return new URL(src, "https://placeholder.invalid").pathname;
  } catch {
    return null;
  }
}

export function isKnownMismatchedSectorPhoto(baseSlug: string, src: string | null | undefined): boolean {
  if (!src) return false;
  const expected = MISMATCHED_SECTOR_PHOTOS[baseSlug];
  return expected !== undefined && mediaPath(src) === expected;
}

/**
 * Arabic records whose sector photo is a verified non-Figma file (live CMS,
 * 2026-12-01). Keyed by the exact record slug; the value pairs the exact file
 * with the Figma sector photo of the record's Polylang counterpart. Only a
 * record whose title and CMS translation link agree is mapped:
 *
 * - `telecom-2` ("الاتصالات", translation of `telecom-technology`): its photo is
 *   `images.png`, a generic stock vector reading "DEMO". It shows the Figma
 *   Telecom & Technology photo while it still carries that exact file.
 *
 * Not mapped, on purpose (CMS corrections instead):
 * - `healthcare-2` ("الرعاية الصحية") also carries `images.png`, but Figma has no
 *   Healthcare sector and its translation link (banking) contradicts its title.
 * - `government-public-authorities-2` carries a lightbulb icon, not the DEMO
 *   file this rule is about.
 * Any other file, or a later CMS photo, on these records is kept.
 */
const MISMATCHED_ARABIC_SECTOR_PHOTOS: Record<string, { file: string; figmaSector: string }> = {
  "telecom-2": { file: "/wp-content/uploads/2026/09/images.png", figmaSector: "telecom-technology" },
};

/** The Figma sector to show for this exact record + file, or null. */
export function knownMismatchedArabicSectorPhoto(recordSlug: string, src: string | null | undefined): string | null {
  if (!src) return null;
  const pair = MISMATCHED_ARABIC_SECTOR_PHOTOS[recordSlug];
  return pair && mediaPath(src) === pair.file ? pair.figmaSector : null;
}

/**
 * Home "What we do" service icons (Figma Home AFTER 636:22628, icon layers
 * 636:22632 … 636:22714). Verified on the live CMS 2026-12-01: all eight service
 * records carry the same upload, `customer-service-02.png` (the Figma icon of
 * CX Operations only), so every card showed the headset. A record shows its own
 * Figma icon (exported SVG, `public/assets/home-1/services`) only while it still
 * carries that exact file. Any other icon an editor uploads later is kept.
 */
const SHARED_SERVICE_ICON = "/wp-content/uploads/2026/09/customer-service-02.png";

const FIGMA_SERVICE_ICONS: Record<string, string> = {
  "cx-operations": "/assets/home-1/services/cx-operations.svg",
  "cx-transformation": "/assets/home-1/services/cx-transformation.svg",
  "quality-as-a-service": "/assets/home-1/services/quality-as-a-service.svg",
  "training-as-a-service": "/assets/home-1/services/training-as-a-service.svg",
  "business-intelligence": "/assets/home-1/services/business-intelligence.svg",
  "technology-services": "/assets/home-1/services/technology-services.svg",
  "hr-outsourcing": "/assets/home-1/services/hr-outsourcing.svg",
  "workforce-management": "/assets/home-1/services/workforce-management.svg",
  "managed-branch-retail": "/assets/home-1/services/managed-branch-retail.svg",
};

/** The Figma icon for this service record, or the CMS icon when it is not the known shared file. */
export function resolveServiceIcon(baseSlug: string, cmsIcon: string | null | undefined): string | null {
  const figma = FIGMA_SERVICE_ICONS[baseSlug];
  if (cmsIcon && figma && mediaPath(cmsIcon) === SHARED_SERVICE_ICON) return figma;
  return cmsIcon ?? null;
}

/**
 * Solutions catalogue panel icons (Figma "Service panels — NEW DESIGN" 636:21781,
 * 24px layers 636:21842, 21929, 22016, 22103, 22190, 22277, 22364, 22451, 22538).
 * Same rule as `resolveServiceIcon`: the live CMS gives every Solution record the
 * shared `customer-service-02.png` (the CX Operations icon), so only that exact file
 * is replaced by the record's own Figma icon (`public/assets/solutions/icons`).
 * Any other icon an editor uploads later wins.
 */
const FIGMA_SOLUTION_ICONS: Record<string, string> = {
  "cx-operations": "/assets/solutions/icons/cx-operations.svg",
  "cx-transformation": "/assets/solutions/icons/cx-transformation.svg",
  "quality-as-a-service": "/assets/solutions/icons/quality-as-a-service.svg",
  "training-as-a-service": "/assets/solutions/icons/training-as-a-service.svg",
  "business-intelligence": "/assets/solutions/icons/business-intelligence.svg",
  "workforce-management": "/assets/solutions/icons/workforce-management.svg",
  "technology-services": "/assets/solutions/icons/technology-services.svg",
  "hr-outsourcing": "/assets/solutions/icons/hr-outsourcing.svg",
  "managed-branch-retail": "/assets/solutions/icons/managed-branch-retail.svg",
};

/** The Figma panel icon of a service (used by the Preview-only ninth panel). */
export const solutionFigmaIcon = (baseSlug: string): string | null => FIGMA_SOLUTION_ICONS[baseSlug] ?? null;

export function resolveSolutionIcon(baseSlug: string, cmsIcon: string | null | undefined): string | null {
  const figma = FIGMA_SOLUTION_ICONS[baseSlug];
  if (cmsIcon && figma && mediaPath(cmsIcon) === SHARED_SERVICE_ICON) return figma;
  return cmsIcon ?? null;
}

/**
 * TEMPORARY CMS data workaround (verified on the live CMS 2026-12-02, owner request
 * for the six approved Figma sectors, Industries AFTER 636:23524).
 *
 * English Industry record 10020, "Banking Insurance & Fintech 2"
 * (`/industry/banking-insurance-fintech-2/`, created 2026-11-10), is a published
 * test copy of record 9603 "Banking Insurance & Fintech": same featured image
 * (`Rectangle-109-2.png`), tags, intro and button, no translation link, and no
 * `menu_order`. It made the Hero list and the Six Sector Groups show seven sectors.
 *
 * It is excluded only while ALL of its verified properties still match (database
 * id, URI and exact title). Any other record, including a legitimate future
 * numbered one, or this record once an editor changes its title or URI, is kept.
 * There is no count limit and no suffix or name pattern. REMOVE this block (and its
 * call in `usableIndustries`) once record 10020 is unpublished in WordPress.
 */
const KNOWN_TEST_SECTOR_RECORD = {
  databaseId: 10020,
  uri: "/industry/banking-insurance-fintech-2/",
  title: "Banking Insurance & Fintech 2",
} as const;

export function isKnownTestSectorRecord(item: { databaseId?: number | null; uri: string; title: string }): boolean {
  return (
    item.databaseId === KNOWN_TEST_SECTOR_RECORD.databaseId &&
    item.uri === KNOWN_TEST_SECTOR_RECORD.uri &&
    item.title.trim() === KNOWN_TEST_SECTOR_RECORD.title
  );
}
