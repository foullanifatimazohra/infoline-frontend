import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { isRoutableInternalPath } from "./lib/routes";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

const LOCALIZED_PATH = new RegExp(`^/(${routing.locales.join("|")})(/.*)?$`);

/**
 * Locale routing, plus a real 404 status for unknown pages. The catch-all route
 * renders the 404 design on the server but can only answer 200 (`notFound()`
 * streams no visible HTML there), so the status is set here, where the URL is
 * checked against the route registry. CMS-driven slugs (`/blog/x`,
 * `/insights/x`) cannot be judged from the URL and keep their page's own answer.
 */
export default function proxy(request: NextRequest) {
  const response = intlMiddleware(request);
  const match = LOCALIZED_PATH.exec(request.nextUrl.pathname);
  if (!match || response.headers.has("location")) return response;

  if (isRoutableInternalPath(match[2] ?? "/")) return response;

  // Same routing, different status. Deliberately no rewrite: when the bound host and
  // the URL's host differ, Next treats a rewrite as external and proxies to itself.
  return new NextResponse(null, { status: 404, headers: response.headers });
}

export const config = {
  // Match all pathnames except for
  // - … if they start with `/api`, `/trpc`, `/_next` or `/_vercel`
  // - … the ones containing a dot (e.g. `favicon.ico`)
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
