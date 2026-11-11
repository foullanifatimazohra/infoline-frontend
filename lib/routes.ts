/**
 * Registry of the site's top-level routes (locale-stripped). It is the single
 * list behind the sitemap and the header's light-theme check for unknown URLs,
 * so adding a route here keeps both in step.
 */

/** Indexable routes, in sitemap order ("" is the home page). */
export const SITEMAP_PATHS = [
  "",
  "/about",
  "/industries",
  "/solutions",
  "/solutions/managed-branch-retail",
  "/case-studies",
  "/careers",
  "/insights",
  "/blog",
  "/contact",
];

/**
 * CMS-backed legal pages: indexable, so in the sitemap, but deliberately not in
 * KNOWN_ROUTES (they keep the light header the 404/unknown-route rule gives them).
 */
export const LEGAL_SITEMAP_PATHS = ["/privacy-policy", "/terms-and-conditions"];

/** Every real top-level route, including ones kept out of the sitemap. */
export const KNOWN_ROUTES = [...SITEMAP_PATHS.filter(Boolean), "/home-1"];

/**
 * Top-level sections whose children are CMS-driven single-segment pages
 * (`app/[locale]/blog/[slug]`, `app/[locale]/insights/[slug]`). Whether a given
 * slug exists is not knowable offline, so any single segment is accepted.
 */
const SINGLE_SEGMENT_CHILDREN = ["/blog", "/insights"];

const ROUTABLE_STATIC = new Set<string>([
  "/",
  ...KNOWN_ROUTES,
  ...LEGAL_SITEMAP_PATHS,
]);

/**
 * True when a root-relative path (locale prefix already stripped; query and
 * hash ignored) resolves to a page this frontend actually serves. Anything else
 * lands on the soft-404 catch-all, so a CMS button must not point there.
 */
export function isRoutableInternalPath(path: string): boolean {
  let pathname = path.split(/[?#]/)[0];
  if (!pathname.startsWith("/")) return false;
  if (pathname.length > 1) pathname = pathname.replace(/\/+$/, "");
  try {
    pathname = decodeURI(pathname);
  } catch {
    return false;
  }
  if (ROUTABLE_STATIC.has(pathname)) return true;
  return SINGLE_SEGMENT_CHILDREN.some((base) => {
    if (!pathname.startsWith(`${base}/`)) return false;
    const rest = pathname.slice(base.length + 1);
    return rest.length > 0 && !rest.includes("/");
  });
}
