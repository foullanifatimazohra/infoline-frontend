import { getClients, type WpLocale } from "@/lib/wp/api";
import type { Client } from "@/lib/wp/types";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";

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
 * The Client logos the Content Team uploaded are 86-151px-wide thumbnails
 * (`mediaDetails` 111x57 etc.), which blur on any display and at 2x DPR. The
 * Figma Home AFTER `clients` row (636:23080) holds the same ten logos as 400x205
 * originals (`/assets/clients/*`, byte-identical to the Figma raw images).
 *
 * Scoped replacement: ONLY these exact known low-resolution CMS uploads (matched
 * by upload path, verified visually 1:1 against the Figma logo) are swapped for
 * their Figma original. Any other file - including a future, better upload for
 * the same record - is untouched and wins. Name, link, alt and order stay the CMS's.
 */
const CMS_LOGO_TO_FIGMA: Record<string, string> = {
  "/wp-content/uploads/2026/09/Ministry-of-Health-Oman.png": "/assets/clients/moh.svg",
  "/wp-content/uploads/2026/09/Telecommunications-Regulatory-Authority.png": "/assets/clients/tra.svg",
  "/wp-content/uploads/2026/09/Asyad.png": "/assets/clients/asyad.svg",
  "/wp-content/uploads/2026/09/Telecommunications-Regulatory-Authority-1.png": "/assets/clients/electricity-water.png",
  "/wp-content/uploads/2026/09/Asyad-1.png": "/assets/clients/paew.svg",
  "/wp-content/uploads/2026/09/div.png": "/assets/clients/oman-post.svg",
  "/wp-content/uploads/2026/09/Asyad-2.png": "/assets/clients/ncsi.svg",
  "/wp-content/uploads/2026/09/Asyad-3.png": "/assets/clients/manpower.svg",
  "/wp-content/uploads/2026/09/Asyad-4.png": "/assets/clients/al-raffd-fund.svg",
  "/wp-content/uploads/2026/09/Asyad-5.png": "/assets/clients/consumer-protection.svg",
};

/** The Figma original for a known low-resolution CMS upload, else the CMS src unchanged. */
export function preferFigmaOriginal(src: string): string {
  try {
    return CMS_LOGO_TO_FIGMA[new URL(src).pathname] ?? src;
  } catch {
    return src;
  }
}

/**
 * When the Figma original is used, the alt describes that image (the locale list is
 * verified against the artwork); some CMS titles name a different organisation
 * (e.g. 9727 "Asyad" holds the Consumer Protection logo).
 */
function verifiedAlt(src: string, locale: WpLocale): string | null {
  const list = (locale === "ar" ? ar : en).HomeV1.clients.logos;
  return list.find((l) => l.src === src)?.alt ?? null;
}

/**
 * TEMPORARY (remove once the CMS is corrected): eight technology-partner
 * records are classified `client` in WordPress (verified 2026-12-01), so they
 * lead the Home Clients carousel with 86x44 logos that the approved Figma row
 * (636:23080, ten logos) does not contain. Each is excluded only while it is
 * still EXACTLY the record id AND the upload file recorded here, never by name.
 * Fixing it in the CMS (set `clientType` to partner, or upload a different
 * logo) makes the entry inert, so corrected data is never overridden; any new
 * client record is unaffected. Partners are not affected (their own filter).
 * Matched against the record id, or the id of its verified English translation.
 */
const MISCLASSIFIED_PARTNERS: Record<number, string> = {
  9743: "/wp-content/uploads/2026/09/Ducont.png",
  9741: "/wp-content/uploads/2026/09/Dubai-Technologies.png",
  9739: "/wp-content/uploads/2026/09/Dion.png",
  9737: "/wp-content/uploads/2026/09/CX.png",
  9735: "/wp-content/uploads/2026/09/Avaya.png",
  9733: "/wp-content/uploads/2026/09/Aspect.png",
  9731: "/wp-content/uploads/2026/09/Konnect-Insights.png",
  9729: "/wp-content/uploads/2026/09/Elevatus.png",
};

function pathOf(src: string | undefined): string | null {
  try {
    return src ? new URL(src).pathname : null;
  } catch {
    return null;
  }
}

/** True for the eight verified misclassified partners (id + known file), see above. */
export function isMisclassifiedPartner(c: Client): boolean {
  const ownPath = pathOf(c.logo?.src);
  const en = c.translations.find((tr) => tr.language === "EN");
  const candidates: [number, string | null][] = [
    [c.databaseId, ownPath],
    ...(en ? ([[en.databaseId, pathOf(en.logo?.src) ?? ownPath]] as [number, string | null][]) : []),
  ];
  return candidates.some(([id, p]) => p !== null && MISCLASSIFIED_PARTNERS[id] === p);
}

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
    const cmsSrc = media?.src;
    if (!cmsSrc) continue;
    const src = preferFigmaOriginal(cmsSrc);
    const swapped = src !== cmsSrc;
    const key = `${c.databaseId || c.id}`;
    const sameAsset = `${cmsSrc}|${c.name.trim().toLowerCase()}`;
    if (seen.has(key) || seen.has(sameAsset)) continue;
    seen.add(key);
    seen.add(sameAsset);
    out.push({ client: c, logo: { id: key || src, src, alt: (swapped ? verifiedAlt(src, locale) : null) ?? ((own?.alt ?? "").trim() || c.name.trim()) } });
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
    byMenuOrder(clients).filter((c) => c.clientTypes.includes(TYPE_CLIENT) && !isMisclassifiedPartner(c)),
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
