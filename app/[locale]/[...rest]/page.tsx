import ThemedNotFound, { notFoundMetadata } from "@/components/sections/not-found";

/**
 * Catch-all for unmatched URLs inside a locale. Renders the 404 design
 * as a real, server-rendered page — full layout
 * (header/footer, fonts, RTL) and CSS in the initial HTML.
 *
 * Deliberately NOT calling notFound() here: not-found boundaries inside
 * dynamic segments stream no visible HTML in Next 16 (they render client-side
 * only), which is exactly the blank page this route exists to avoid. The 404
 * status is set in `proxy.ts`; the page is also marked noindex.
 */
export const generateMetadata = notFoundMetadata;

export default function CatchAllPage() {
  return <ThemedNotFound />;
}
