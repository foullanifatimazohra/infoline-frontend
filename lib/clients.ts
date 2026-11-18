import { getClients, type WpLocale } from "@/lib/wp/api";
import type { Client } from "@/lib/wp/types";

/** A CMS client or partner logo that is safe to render (has a media URL and an alt). */
export type ClientLogo = { id: string; src: string; alt: string };

export type ClientLogosResult = {
  /** `ok`: at least one renderable logo. `empty`: CMS answered, nothing usable. `error`: CMS failed. */
  status: "ok" | "empty" | "error";
  logos: ClientLogo[];
};

/** The two approved Partners marquee rows. */
export type PartnerRows = { rowOne: ClientLogo[]; rowTwo: ClientLogo[] };

export type PartnerLogosResult = {
  status: "ok" | "empty" | "error";
  rows: PartnerRows;
};

const EMPTY_ROWS: PartnerRows = { rowOne: [], rowTwo: [] };

/** `clientDetails.clientType` value (lowercased) for each classification. */
const TYPE_CLIENT = "client";
const TYPE_PARTNER = "partner";

/**
 * CMS order: `menuOrder` ascending (WordPress default 0 when unset), ties keep
 * the order the CMS returned (stable sort). Creation date is never consulted.
 */
function byMenuOrder(clients: Client[]): Client[] {
  return clients
    .map((c, i) => ({ c, i }))
    .sort((a, b) => (a.c.menuOrder ?? 0) - (b.c.menuOrder ?? 0) || a.i - b.i)
    .map((x) => x.c);
}

/**
 * Turns classified CMS records into renderable logos (shared by Clients and Partners).
 *
 * - Media: the record's own featured image first. For an Arabic record without
 *   one, the English logo of the SAME record, reached only through the verified
 *   Polylang `translations` relationship (never by comparing names). Alt text and
 *   name always stay the record's own; no English text is borrowed.
 * - Records with no usable media at all are skipped (never a broken image,
 *   never a substitute asset).
 * - Only true duplicates are collapsed: same record id, or same logo file AND
 *   same name. Distinct records that merely share a name (or a logo) are kept.
 * - Alt text is the media alt when set, else the record's own title.
 */
function toLogoEntries(clients: Client[], locale: WpLocale): { logo: ClientLogo; client: Client }[] {
  const seen = new Set<string>();
  const out: { logo: ClientLogo; client: Client }[] = [];
  for (const c of clients) {
    const own = c.logo?.src ? c.logo : null;
    const translated =
      own || locale !== "ar"
        ? null
        : (c.translations.find((tr) => tr.language === "EN" && tr.logo?.src)?.logo ?? null);
    const media = own ?? translated;
    const src = media?.src;
    if (!src) continue;
    const key = `${c.databaseId || c.id}`;
    const sameAsset = `${src}|${c.name.trim().toLowerCase()}`;
    if (seen.has(key) || seen.has(sameAsset)) continue;
    seen.add(key);
    seen.add(sameAsset);
    out.push({ client: c, logo: { id: key || src, src, alt: (own?.alt ?? "").trim() || c.name.trim() } });
  }
  return out;
}

/**
 * Records classified `client`, in CMS order. Unclassified records (empty
 * `clientType`) are not shown: classification is the Content Team's job and is
 * never guessed from names.
 */
export function toClientLogos(clients: Client[], locale: WpLocale = "en"): ClientLogo[] {
  return toLogoEntries(
    byMenuOrder(clients).filter((c) => c.clientTypes.includes(TYPE_CLIENT)),
    locale,
  ).map((e) => e.logo);
}

/** `clientDetails.row` -> 1 | 2. Accepts "1", "2", "row 1", "Row-2"; anything else is invalid. */
export function parsePartnerRow(rows: string[]): 1 | 2 | null {
  for (const raw of rows) {
    const m = /^(?:row[\s_-]*)?([12])$/i.exec(raw.trim());
    if (m) return m[1] === "1" ? 1 : 2;
  }
  return null;
}

/** Partners already reported as unassigned this process, so a log is written once per record. */
const reportedUnassigned = new Set<string>();

/**
 * Records classified `partner`, split into the two marquee rows by
 * `clientDetails.row` and ordered by `menuOrder` inside each row.
 *
 * Only a valid row (1 or 2) places a partner. A partner whose row is missing or
 * not 1/2 is NOT shown: editorial placement is never inferred or balanced by
 * the frontend. It is reported once per record (console) so the Content Team can
 * set the row (docs/backend/clients-partners-handoff.md). There is no static
 * fallback list.
 */
export function toPartnerRows(clients: Client[], locale: WpLocale = "en"): PartnerRows {
  const entries = toLogoEntries(
    byMenuOrder(clients).filter((c) => c.clientTypes.includes(TYPE_PARTNER)),
    locale,
  );
  const rows: PartnerRows = { rowOne: [], rowTwo: [] };
  for (const { client, logo } of entries) {
    const row = parsePartnerRow(client.rows);
    if (row === 1) rows.rowOne.push(logo);
    else if (row === 2) rows.rowTwo.push(logo);
    else if (!reportedUnassigned.has(logo.id)) {
      reportedUnassigned.add(logo.id);
      console.warn(
        `[cms] Partner "${client.name}" (id ${logo.id}) has no valid row (expected 1 or 2); not shown. Content Team: set the partner row.`,
      );
    }
  }
  return rows;
}

/** Server-side CMS access. Any failure resolves `error` with no logos. */
export async function getClientLogosSafe(locale: WpLocale = "en"): Promise<ClientLogosResult> {
  try {
    const logos = toClientLogos(await getClients(locale), locale);
    return { status: logos.length ? "ok" : "empty", logos };
  } catch {
    return { status: "error", logos: [] };
  }
}

/** Server-side CMS access for Partners. `empty` (nothing classified) is distinct from `error` (CMS failed). */
export async function getPartnerLogosSafe(locale: WpLocale = "en"): Promise<PartnerLogosResult> {
  try {
    const rows = toPartnerRows(await getClients(locale), locale);
    return { status: rows.rowOne.length + rows.rowTwo.length ? "ok" : "empty", rows };
  } catch {
    return { status: "error", rows: EMPTY_ROWS };
  }
}
