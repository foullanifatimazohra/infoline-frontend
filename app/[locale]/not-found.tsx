import ThemedNotFound, { notFoundMetadata } from "@/components/sections/not-found";

/**
 * Locale-aware 404 boundary fallback. Renders the same 404 design as the
 * catch-all page for any request that reaches the not-found boundary inside a
 * locale (e.g. notFound() thrown deeper in the tree).
 */
export const generateMetadata = notFoundMetadata;

export default function NotFoundPage() {
  return <ThemedNotFound />;
}
