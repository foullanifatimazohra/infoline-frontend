import { sanitizeCmsHtml } from "@/lib/cms-html";
import { wpFetch } from "@/lib/wp/client";

/**
 * CMS legal pages (Privacy Policy, Terms & Conditions).
 *
 * Verified against the production WPGraphQL schema: `page(id: <uri>, idType: URI)`
 * returns the English page (`title`, HTML `content`); its Arabic version is
 * `translation(language: AR)` with the same fields. Both are looked up by the
 * English URI, so one request serves either locale.
 *
 * Outcomes are kept distinct, and nothing is invented:
 * - `ok`       the page for the requested locale, with non-empty sanitized body
 * - `missing`  the CMS answered but has no usable page for that locale (page
 *              absent, translation absent, or empty title/content)
 * - throws     CMS/transport failure (`WpRequestError`): never "no content"
 * Arabic never falls back to the English page.
 */
export const LEGAL_PAGES = {
  "privacy-policy": "/privacy-policy",
  "terms-and-conditions": "/terms-and-conditions",
} as const;

export type LegalSlug = keyof typeof LEGAL_PAGES;

export const LEGAL_PAGE_BY_URI = /* GraphQL */ `
  query LegalPageByUri($uri: ID!) {
    page(id: $uri, idType: URI) {
      title
      content
      translation(language: AR) {
        title
        content
      }
    }
  }
`;

type RawLegalFields = { title?: string | null; content?: string | null };
type RawLegalPage = (RawLegalFields & { translation?: RawLegalFields | null }) | null;

export type LegalPage = { title: string; html: string };

export type LegalPageResult = { kind: "ok"; page: LegalPage } | { kind: "missing" };

/** Picks the locale's fields and validates them; pure. */
export function selectLegalPage(raw: RawLegalPage, locale: "en" | "ar"): LegalPageResult {
  if (!raw) return { kind: "missing" };
  const fields = locale === "ar" ? raw.translation : raw;
  const title = fields?.title?.replace(/\s+/g, " ").trim();
  const html = sanitizeCmsHtml(fields?.content, locale);
  // Markup without visible text (e.g. only empty tags) is not content.
  const hasText = html.replace(/<[^>]*>/g, "").trim().length > 0;
  if (!title || !hasText) return { kind: "missing" };
  return { kind: "ok", page: { title, html } };
}

export async function loadLegalPage(slug: LegalSlug, locale: "en" | "ar"): Promise<LegalPageResult> {
  const data = await wpFetch<{ page: RawLegalPage }>(
    LEGAL_PAGE_BY_URI,
    { uri: LEGAL_PAGES[slug] },
    undefined,
    { roots: ["page"] },
  );
  return selectLegalPage(data.page, locale);
}

/** Meta description: the opening words of the page's own CMS text, cut at a word. Pure. */
export function legalDescription(html: string, max = 160): string {
  const paragraph = /<p[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1] ?? html;
  const text = paragraph
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&#0?39;|&#8217;|&rsquo;/g, "’")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  return text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, "")}…`;
}
