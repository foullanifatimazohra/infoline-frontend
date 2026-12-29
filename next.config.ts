import { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { cmsImageConfig } from "./lib/cms-images";

/**
 * Baseline security headers for every response. The CSP restricts only framing,
 * plugins and <base>: it leaves scripts, Turnstile, CMS media and GraphQL alone.
 * A script-src policy needs nonces on Next's inline scripts and is separate work.
 */
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
];

const nextConfig: NextConfig = {
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  poweredByHeader: false,
  compress: true,
  images: cmsImageConfig(),
  experimental: {
    // framer-motion isn't in Next's built-in optimizePackageImports list
    // (lucide-react already is); it ships many named exports and is imported
    // across most sections, so per-export tracing keeps unused exports out
    // of each route's client bundle.
    optimizePackageImports: ["framer-motion"],
  },
};

const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);
