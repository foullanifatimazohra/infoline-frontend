/**
 * Figma heading accents for the two About headings that carry them. The CMS
 * heading is one plain string with no accent field (Backend dependency), so the
 * accent is applied by an EXACT match on the approved heading text:
 *
 * - Who we are, Figma 636:23186: "Infoline," (comma included) in the brand blue.
 * - Quality credentials, Figma 636:23201: "ISO 9001:2015" and "COPC-certified" in the brand blue.
 *
 * Any other heading (a later CMS edit, even one character different, or another
 * language) renders as plain text, so valid CMS updates are never re-coloured and
 * no other occurrence of these words on the site is touched. Output is data for
 * `MaskText` segments (React text nodes), never HTML.
 */
export type AccentSegment = { text: string; className?: string };

/** The darker brand blue: the client's primary #0BB4FF is only 2.34:1 on white (review item 38). */
export const HEADING_ACCENT_CLASS = "text-brandblue-600";

const APPROVED: { heading: string; parts: { text: string; accent: boolean }[] }[] = [
  {
    heading: "About Infoline, Journey and Commitment",
    parts: [
      { text: "About", accent: false },
      { text: "Infoline,", accent: true },
      { text: "Journey and Commitment", accent: false },
    ],
  },
  {
    heading: "ISO 9001:2015 quality management, with COPC-certified personnel embedded across operations",
    parts: [
      { text: "ISO 9001:2015", accent: true },
      { text: "quality management, with", accent: false },
      { text: "COPC-certified", accent: true },
      { text: "personnel embedded across operations", accent: false },
    ],
  },
];

export function accentSegments(heading: string): AccentSegment[] {
  const hit = APPROVED.find((a) => a.heading === heading);
  if (!hit) return [{ text: heading }];
  return hit.parts.map((p) => (p.accent ? { text: p.text, className: HEADING_ACCENT_CLASS } : { text: p.text }));
}
