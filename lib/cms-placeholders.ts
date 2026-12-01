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
