/**
 * Preview-only content gate. Some Figma-derived content (Home Hero figures, About
 * Leadership people) was shown for authorized design review at the owner's request
 * but has NOT been approved for publication. It may render only where the
 * deployment is positively known to be a non-production one:
 *
 * - Vercel `preview` or `development`, or
 * - no `VERCEL_ENV` at all AND a non-production Node build (local dev, tests).
 *
 * Vercel Production, any unrecognised `VERCEL_ENV`, and a production build with no
 * `VERCEL_ENV` (self-hosted) all stay closed, so an unknown environment never
 * publishes unapproved content.
 */
export function isPreviewContentAllowed(
  vercelEnv: string | undefined = process.env.VERCEL_ENV,
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  if (vercelEnv === undefined || vercelEnv === "") return nodeEnv !== "production";
  return vercelEnv === "preview" || vercelEnv === "development";
}
