/**
 * Pure helpers for CMS contact details; safe to import from client components.
 * Deliberately has no import from the WP layer (the runtime-preservation test
 * keeps that layer reachable only from wired modules). `SiteSettings` in
 * lib/wp/types is structurally assignable to `SiteSettingsData`.
 */
export type SiteSettingsData = {
  contactEmail: string | null;
  contactPhone: string | null;
  footerTagline?: string | null;
  socialHeading?: string | null;
  legalName?: string | null;
  socialLinks: { platform: string; url: string }[];
};

/** Isolates so a phone number keeps its LTR order inside an Arabic sentence. */
export const ltr = (text: string) => `\u2066${text}\u2069`;

/** Phone as a `tel:` href (digits and a leading plus only). */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/(?!^\+)[^\d]/g, "")}`;
}

export type ContactDetails = { email: string; phone: string };

/**
 * CMS values win; the locale values (existing static copy) apply only when the
 * CMS value is missing.
 */
export function resolveContact(
  settings: SiteSettingsData | null,
  fallback: ContactDetails,
): ContactDetails {
  return {
    email: settings?.contactEmail ?? fallback.email,
    phone: settings?.contactPhone ?? fallback.phone,
  };
}

/**
 * Head office on Google Maps: the "Infoline New Office" listing in Knowledge Oasis
 * Muscat, the same spot as the pin in /assets/contact/map.jpg. The place id opens
 * that listing; the coordinates are Google's fallback if the listing is removed.
 * The CMS has no location field.
 */
const OFFICE_PLACE = { id: "ChIJKVIkJgDjjT4RuNfCnJlSDzA", coordinates: "23.5650853,58.1673459" };

/** Google Maps URL (no API key needed) for the head office, in the page's language. */
export function officeMapUrl(locale: string): string {
  const query = new URLSearchParams({
    api: "1",
    query: OFFICE_PLACE.coordinates,
    query_place_id: OFFICE_PLACE.id,
    hl: locale,
  });
  return `https://www.google.com/maps/search/?${query}`;
}

export type SocialItem = { platform: string; url: string; label: string };

/** CMS social links with their localized label; empty when the CMS gave none. */
export function socialItems(
  settings: SiteSettingsData | null,
  labels: Record<string, string>,
): SocialItem[] {
  return (settings?.socialLinks ?? []).map(({ platform, url }) => ({
    platform,
    url,
    label: labels[platform] ?? platform,
  }));
}

/**
 * Contact "Follow us" platforms and their order (Figma Contact AFTER 636:21363:
 * LinkedIn, X, Facebook). Independent of the footer's own list and order. Matched
 * on the stable platform id; the first CMS record per platform is used, its URL
 * and label untouched. Other CMS platforms are simply not shown here.
 */
export const CONTACT_SOCIAL_PLATFORMS = ["linkedin", "x", "facebook"] as const;

export function contactSocials<T extends { platform: string }>(socials: T[]): T[] {
  return CONTACT_SOCIAL_PLATFORMS.flatMap((platform) => socials.filter((s) => s.platform === platform).slice(0, 1));
}

/**
 * Tagline as display lines. Editors may break lines themselves; otherwise the
 * text is split at sentence ends so the footer keeps its designed line-by-line
 * layout. Splitting is presentational only; no words are added or changed.
 */
export function taglineLines(tagline: string | null | undefined): string[] {
  const text = tagline?.trim();
  if (!text) return [];
  const byNewline = text
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (byNewline.length > 1) return byNewline;
  return text
    .split(/(?<=[.!?؟۔])\s+/)
    .map((l) => l.trim())
    .filter(Boolean);
}
