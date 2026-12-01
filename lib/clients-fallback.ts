import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import {
  getClientLogosSafe,
  getPartnerLogosSafe,
  type ClientLogo,
  type ClientLogosResult,
  type PartnerLogosResult,
  type PartnerRows,
} from "@/lib/clients";
type WpLocale = "en" | "ar";

/**
 * Approved static logo collections, used only when the CMS yields nothing
 * renderable (owner direction 2026-12-01: CMS first, static fallback).
 *
 * Collections are never merged: as soon as the CMS returns one usable client
 * logo (or places one partner in a row), the CMS list is rendered as is and the
 * fallback is not consulted. `status` keeps describing the CMS alone.
 *
 * - Clients: `HomeV1.clients.logos` in the locale files, the ten logos of the
 *   Figma Home AFTER `clients` row (636:23080), in Figma order, alt per language.
 * - Partners: the two approved marquee rows (Figma `section#partners`
 *   636:23019, 8 + 9 logos), restored from the pre-CMS component (46420cf^).
 */
const CLIENT_FALLBACK: Record<WpLocale, ClientLogo[]> = {
  en: en.HomeV1.clients.logos.map((l, i) => ({ id: `fallback-${i}`, src: l.src, alt: l.alt })),
  ar: ar.HomeV1.clients.logos.map((l, i) => ({ id: `fallback-${i}`, src: l.src, alt: l.alt })),
};

const partner = (name: string, file: string): ClientLogo => ({
  id: `fallback-${file}`,
  src: `/assets/partners/${file}`,
  alt: name,
});

export const PARTNER_FALLBACK_ROWS: PartnerRows = {
  rowOne: [
    partner("Dubai Technologies", "dubai-technologies.png"),
    partner("Salesforce", "salesforce.png"),
    partner("Konnect Insights", "konnect-insights.png"),
    partner("Elevatus", "elevatus.png"),
    partner("Locuz", "locuz.png"),
    partner("Microsoft", "microsoft.png"),
    partner("NCircle", "ncircle.png"),
    partner("CX Republic", "cx-republic.png"),
  ],
  rowTwo: [
    partner("Aspect", "aspect.png"),
    partner("Dion", "dion.png"),
    partner("In10s", "in10s.png"),
    partner("Fluentgrid", "fluentgrid.png"),
    partner("EMC", "emc.png"),
    partner("SAP", "sap.png"),
    partner("Tech Mahindra", "tech-mahindra.png"),
    partner("Symantec", "symantec.png"),
    partner("Avaya", "avaya.png"),
  ],
};

export function clientLogoFallback(locale: WpLocale): ClientLogo[] {
  return CLIENT_FALLBACK[locale];
}

/** CMS logos when there is at least one, else the approved list for the language. */
export function withClientLogoFallback(result: ClientLogosResult, locale: WpLocale): ClientLogosResult {
  return result.logos.length > 0 ? result : { ...result, logos: clientLogoFallback(locale) };
}

/** CMS rows when any partner is placed, else the approved two rows. */
export function withPartnerFallback(result: PartnerLogosResult): PartnerLogosResult {
  const placed = result.rows.rowOne.length + result.rows.rowTwo.length > 0;
  return placed ? result : { ...result, rows: PARTNER_FALLBACK_ROWS };
}

export async function getClientLogosResolved(locale: WpLocale = "en"): Promise<ClientLogosResult> {
  return withClientLogoFallback(await getClientLogosSafe(locale), locale);
}

export async function getPartnerLogosResolved(locale: WpLocale = "en"): Promise<PartnerLogosResult> {
  return withPartnerFallback(await getPartnerLogosSafe(locale));
}
