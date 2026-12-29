/**
 * Pure navigation model: menu types, URL classification and tree building.
 * No CMS client import, so client components can use it (see lib/navigation.ts
 * for the loader). Behaviour is documented there.
 */

import { isHiddenPath } from "@/lib/routes";

export type RawMenuItem = {
  databaseId?: number | null;
  parentDatabaseId?: number | null;
  order?: number | null;
  label?: string | null;
  url?: string | null;
  path?: string | null;
  target?: string | null;
};

/**
 * How a menu item behaves:
 * - `internal`  a frontend route (locale-stripped; the i18n `Link` adds the prefix)
 * - `external`  another site, mailto: or tel:
 * - `anchor`    a same-page `#fragment`
 * - `none`      non-actionable (bare `#`, empty, invalid): rendered as plain text
 */
export type MenuTarget =
  | { kind: "internal"; href: string }
  | { kind: "external"; href: string; newTab: boolean }
  | { kind: "anchor"; href: string }
  | { kind: "none" };

export type MenuNode = { id: string; label: string; target: MenuTarget; children: MenuNode[] };

export type FooterColumn = { id: string; title: string; target: MenuTarget; links: MenuNode[] };

export type MenuResult<T> =
  | { status: "ok"; items: T[] }
  | { status: "empty"; items: [] }
  | { status: "error"; items: [] };

export type Navigation = {
  header: MenuResult<MenuNode>;
  footer: MenuResult<FooterColumn>;
  legal: MenuResult<MenuNode>;
};

const NONE: MenuTarget = { kind: "none" };

/** WordPress-internal paths that must never become frontend links. */
const WP_PRIVATE_PATH = /^\/(wp-admin|wp-content|wp-includes|wp-json|wp-login\.php|graphql)(\/|$|\?|#)/i;
const LOCALE_PREFIX = /^\/(en|ar)(?=\/|\?|#|$)/i;

/** Hosts whose absolute URLs are really this site's own routes (CMS + frontend). */
function ownHosts(extra: readonly string[] = []): Set<string> {
  const hosts = new Set(extra.map((h) => h.toLowerCase()));
  for (const candidate of [process.env.NEXT_PUBLIC_WPGRAPHQL_ENDPOINT, process.env.NEXT_PUBLIC_SITE_URL]) {
    try {
      if (candidate) hosts.add(new URL(candidate).hostname.toLowerCase());
    } catch {
      /* ignored: an unparsable env value simply adds no host */
    }
  }
  return hosts;
}

/** `/ar/about?x=1` -> `/about?x=1`; `/en` -> `/`. Never doubles a locale prefix. */
function internalPath(path: string): MenuTarget {
  if (WP_PRIVATE_PATH.test(path)) return NONE;
  const stripped = path.replace(LOCALE_PREFIX, "");
  const href = stripped === "" || stripped.startsWith("?") || stripped.startsWith("#") ? `/${stripped}` : stripped;
  return { kind: "internal", href };
}

/**
 * Classifies a CMS URL. Pure.
 * - bare `#` / empty / unparsable / unsupported scheme -> `none`
 * - `#section` -> same-page anchor, kept as is
 * - `/path` -> internal, locale prefix stripped
 * - absolute URL on the CMS or site host -> internal path (never the WP admin domain)
 * - any other absolute http(s) URL -> external, new tab
 * - `mailto:` / `tel:` -> external, same tab
 */
export function resolveMenuTarget(rawUrl: string | null | undefined, extraOwnHosts: readonly string[] = []): MenuTarget {
  const value = (rawUrl ?? "").trim();
  if (!value || value === "#") return NONE;
  if (/\s/.test(value) && !value.startsWith("#")) return NONE;
  if (value.startsWith("#")) return { kind: "anchor", href: value };
  if (value.startsWith("//")) return NONE;
  if (value.startsWith("/")) return internalPath(value);

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return NONE;
  }
  if (url.protocol === "mailto:" || url.protocol === "tel:") {
    return { kind: "external", href: value, newTab: false };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return NONE;
  if (ownHosts(extraOwnHosts).has(url.hostname.toLowerCase())) {
    return internalPath(`${url.pathname}${url.search}${url.hash}`);
  }
  return { kind: "external", href: url.toString(), newTab: true };
}

/** Prefers `url`; falls back to `path` when the CMS leaves `url` empty. */
function targetOf(item: RawMenuItem, extraOwnHosts?: readonly string[]): MenuTarget {
  const primary = resolveMenuTarget(item.url, extraOwnHosts);
  return primary.kind === "none" && !item.url?.trim() ? resolveMenuTarget(item.path, extraOwnHosts) : primary;
}

const cleanLabel = (label: string | null | undefined) => (label ?? "").replace(/\s+/g, " ").trim();

/**
 * Builds the parent/child tree: ordered by CMS `order` (then id), items without
 * a label dropped (with their subtree), an item whose parent is absent treated
 * as top-level, and cycles unreachable from a root discarded. Pure.
 */
export function buildMenuTree(raw: readonly RawMenuItem[], extraOwnHosts?: readonly string[]): MenuNode[] {
  const items = raw.filter((i): i is RawMenuItem & { databaseId: number } => typeof i?.databaseId === "number");
  const ids = new Set(items.map((i) => i.databaseId));
  const sorted = [...items].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.databaseId - b.databaseId,
  );

  const byParent = new Map<number | null, typeof sorted>();
  for (const item of sorted) {
    const parent =
      item.parentDatabaseId != null && ids.has(item.parentDatabaseId) && item.parentDatabaseId !== item.databaseId
        ? item.parentDatabaseId
        : null;
    byParent.set(parent, [...(byParent.get(parent) ?? []), item]);
  }

  const seen = new Set<number>();
  const build = (parent: number | null): MenuNode[] => {
    const nodes: MenuNode[] = [];
    for (const item of byParent.get(parent) ?? []) {
      if (seen.has(item.databaseId)) continue;
      seen.add(item.databaseId);
      const label = cleanLabel(item.label);
      if (!label) continue;
      const target = targetOf(item, extraOwnHosts);
      if (target.kind === "internal" && isHiddenPath(target.href)) continue;
      nodes.push({
        id: String(item.databaseId),
        label,
        target,
        children: build(item.databaseId),
      });
    }
    return nodes;
  };
  return build(null);
}

/**
 * The live FOOTER menu still labels its last column "Get in Touch" (2026-12-01);
 * Figma (636:22757) says "Get in touch". Only that exact top-level title is
 * corrected, and only its text: the item, its destination and its children stay
 * the CMS's. Any other label, or an edited version of this one, is kept as is.
 */
const STALE_FOOTER_COLUMN_TITLE = "Get in Touch";
const FIGMA_FOOTER_COLUMN_TITLE = "Get in touch";

/**
 * Same approach for the link inside that column: the live CMS label is
 * "Partnership inquiry" (2026-12-01); Figma (Shared AFTER 636:19287) says
 * "Partnership enquiry". Corrected only for that exact label, and only inside
 * the "Get in touch" column; the link's destination is untouched, and any
 * other or edited label stays the CMS's.
 */
const STALE_PARTNERSHIP_LABEL = "Partnership inquiry";
const FIGMA_PARTNERSHIP_LABEL = "Partnership enquiry";

/** Footer columns are the top-level groups; their children are the column links. */
export function toFooterColumns(tree: readonly MenuNode[]): FooterColumn[] {
  return tree.map((node) => {
    const isContactColumn = node.label === STALE_FOOTER_COLUMN_TITLE || node.label === FIGMA_FOOTER_COLUMN_TITLE;
    return {
      id: node.id,
      title: node.label === STALE_FOOTER_COLUMN_TITLE ? FIGMA_FOOTER_COLUMN_TITLE : node.label,
      target: node.target,
      links: isContactColumn
        ? node.children.map((l) => (l.label === STALE_PARTNERSHIP_LABEL ? { ...l, label: FIGMA_PARTNERSHIP_LABEL } : l))
        : node.children,
    };
  });
}
