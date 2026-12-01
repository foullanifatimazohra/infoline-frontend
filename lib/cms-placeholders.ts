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
 * Published test copies of records ("Banking Insurance & Fintech 2") are not
 * filtered: a numbered copy with identical content cannot be told apart safely
 * from a legitimate numbered series, so they are a CMS correction (unpublish).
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
