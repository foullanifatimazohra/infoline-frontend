import { getClients, type WpLocale } from "@/lib/wp/api";
import type { Client } from "@/lib/wp/types";

/** A CMS client logo that is safe to render (has a media URL and an alt). */
export type ClientLogo = { id: string; src: string; alt: string };

export type ClientLogosResult = {
  /** `ok`: at least one renderable logo. `empty`: CMS answered, nothing usable. `error`: CMS failed. */
  status: "ok" | "empty" | "error";
  logos: ClientLogo[];
};

/**
 * Turns raw CMS client records into renderable logos.
 *
 * - CMS order is kept (the `Client` type exposes no explicit order field).
 * - Records without a media URL are skipped (never a broken image, never a
 *   substitute asset). Arabic records without logos therefore render nothing.
 * - Only true duplicates are collapsed: same record id, or same logo file AND
 *   same name. Distinct records that merely share a name (or a logo) are kept.
 * - Alt text is the media alt when set, else the record's own title.
 */
export function toClientLogos(clients: Client[]): ClientLogo[] {
  const seen = new Set<string>();
  const out: ClientLogo[] = [];
  for (const c of clients) {
    const src = c.logo?.src;
    if (!src) continue;
    const key = `${c.databaseId || c.id}`;
    const sameAsset = `${src}|${c.name.trim().toLowerCase()}`;
    if (seen.has(key) || seen.has(sameAsset)) continue;
    seen.add(key);
    seen.add(sameAsset);
    out.push({ id: key || src, src, alt: c.logo?.alt?.trim() || c.name.trim() });
  }
  return out;
}

/** Server-side CMS access. Any failure resolves `error` with no logos. */
export async function getClientLogosSafe(locale: WpLocale = "en"): Promise<ClientLogosResult> {
  try {
    const logos = toClientLogos(await getClients(locale));
    return { status: logos.length ? "ok" : "empty", logos };
  } catch {
    return { status: "error", logos: [] };
  }
}
