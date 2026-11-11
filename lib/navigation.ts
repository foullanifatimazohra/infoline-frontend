import { wpFetch } from "@/lib/wp/client";
import {
  buildMenuTree,
  toFooterColumns,
  type MenuNode,
  type MenuResult,
  type Navigation,
  type RawMenuItem,
} from "@/lib/menu-model";

export * from "@/lib/menu-model";

/**
 * CMS navigation menus (Header, Footer, Legal).
 *
 * Verified against the production WPGraphQL schema: `menuItems(where: {location})`
 * with one location per menu and language (`HEADER`, `HEADER___AR`, `FOOTER`,
 * `FOOTER___AR`, `LEGAL`, `LEGAL___AR`). Items carry `databaseId`,
 * `parentDatabaseId`, `order`, `label`, `url`, `path` and `target`; URLs are
 * relative and locale-free (the Arabic menu points at the same paths).
 *
 * Outcomes are kept distinct, and nothing is invented:
 * - `ok`     the CMS returned usable items for that locale
 * - `empty`  the CMS answered but the menu has no usable items (Content Team gap)
 * - `error`  the request failed (CMS/transport); the failure is logged on the server
 * There is no static fallback: Arabic never receives English records, and a
 * failed or empty menu renders as no menu rather than as made-up links.
 */

export type MenuLocale = "en" | "ar";
export type MenuName = "header" | "footer" | "legal";

export const MENU_LOCATION: Record<MenuName, Record<MenuLocale, string>> = {
  header: { en: "HEADER", ar: "HEADER___AR" },
  footer: { en: "FOOTER", ar: "FOOTER___AR" },
  legal: { en: "LEGAL", ar: "LEGAL___AR" },
};

export const NAVIGATION_MENU = /* GraphQL */ `
  query NavigationMenu($location: MenuLocationEnum!) {
    menuItems(first: 100, where: { location: $location }) {
      nodes {
        databaseId
        parentDatabaseId
        order
        label
        url
        path
        target
      }
    }
  }
`;

const result = <T>(items: T[]): MenuResult<T> =>
  items.length > 0 ? { status: "ok", items } : { status: "empty", items: [] };

const failed = (): MenuResult<never> => ({ status: "error", items: [] });

async function loadMenu(name: MenuName, locale: MenuLocale): Promise<RawMenuItem[]> {
  const data = await wpFetch<{ menuItems: { nodes: RawMenuItem[] } | null }>(
    NAVIGATION_MENU,
    { location: MENU_LOCATION[name][locale] },
    undefined,
    { roots: ["menuItems"] },
  );
  return data.menuItems?.nodes ?? [];
}

async function settle<T>(name: MenuName, locale: MenuLocale, map: (tree: MenuNode[]) => T[]): Promise<MenuResult<T>> {
  try {
    return result(map(buildMenuTree(await loadMenu(name, locale))));
  } catch (error) {
    // A technical failure, distinct from an empty menu. Kind only; no query or URL.
    const kind = error instanceof Error && "kind" in error ? String((error as { kind: unknown }).kind) : "unknown";
    console.error(`[navigation] ${name} menu (${locale}) unavailable: ${kind}`);
    return failed();
  }
}

/** Never throws: each menu resolves independently to ok / empty / error. */
export async function loadNavigation(locale: MenuLocale): Promise<Navigation> {
  const [header, footer, legal] = await Promise.all([
    settle("header", locale, (tree) => tree),
    settle("footer", locale, toFooterColumns),
    settle("legal", locale, (tree) => tree),
  ]);
  return { header, footer, legal };
}
