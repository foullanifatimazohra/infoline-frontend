import { getSiteSettings, type WpLocale } from "@/lib/wp/api";
import type { SiteSettings } from "@/lib/wp/types";

/**
 * Server-only access to CMS site settings (contact details, social profiles).
 * Pure helpers for rendering them live in `lib/contact-details.ts` so client
 * components can use them without pulling the CMS client into the bundle.
 *
 * Failure policy: any CMS failure (unconfigured endpoint, timeout, GraphQL or
 * contract error) resolves `null`. Callers then render only what is already in
 * the locale files and no social links; nothing is invented. The underlying
 * fetch is cached for an hour by the Next data cache, so layouts and pages that
 * call this share one request.
 */
export async function getSiteSettingsSafe(locale: WpLocale = "en"): Promise<SiteSettings | null> {
  try {
    return await getSiteSettings(locale);
  } catch {
    return null;
  }
}
