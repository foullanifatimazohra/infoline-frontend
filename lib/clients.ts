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

/**
 * Records classified `partner`, split into the two marquee rows by
 * `clientDetails.row` and ordered by `menuOrder` inside each row.
 *
 * A partner whose row is missing or not 1/2 is not dropped: it joins the row
 * that currently holds fewer logos (row one on a tie) so no content is lost and
 * the rows stay balanced. The Content Team must still set the row (see
 * docs/backend/clients-partners-handoff.md). There is no static fallback list.
 */
export function toPartnerRows(clients: Client[], locale: WpLocale = "en"): PartnerRows {
  const entries = toLogoEntries(
    byMenuOrder(clients).filter((c) => c.clientTypes.includes(TYPE_PARTNER)),
    locale,
  );
  const rows: PartnerRows = { rowOne: [], rowTwo: [] };
  const unassigned: ClientLogo[] = [];
  const placed: { logo: ClientLogo; row: 1 | 2 | null }[] = entries.map((e) => ({
    logo: e.logo,
    row: parsePartnerRow(e.client.rows),
  }));
  for (const p of placed) {
    if (p.row === 1) rows.rowOne.push(p.logo);
    else if (p.row === 2) rows.rowTwo.push(p.logo);
    else unassigned.push(p.logo);
  }
  // Keep menuOrder inside each row when unassigned partners are balanced in.
  const order = new Map(placed.map((p, i) => [p.logo.id, i]));
  for (const logo of unassigned) {
    (rows.rowOne.length <= rows.rowTwo.length ? rows.rowOne : rows.rowTwo).push(logo);
  }
  const sortRow = (r: ClientLogo[]) => r.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  sortRow(rows.rowOne);
  sortRow(rows.rowTwo);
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
