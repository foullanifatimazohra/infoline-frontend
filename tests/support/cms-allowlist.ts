/**
 * The only CMS traffic a test run may produce. Each wired route adds exactly
 * the operation it needs; anything else (another page starting to fetch, a
 * mutation, an unknown query) still fails the run.
 */
export const ALLOWED_CMS_OPERATIONS: readonly string[] = [
  "Insights", // /[locale]/insights (every Insight type)
  "InsightTypeInsights", // /[locale]/blog (article term) and its "Load more" server action
  "InsightByUri", // /[locale]/insights/[slug] (CMS detail by authoritative URI)
  "Posts", // /[locale]/blog/[slug] locale check
  "PostBySlug", // /[locale]/blog/[slug] (CMS posts)
  "Careers", // /[locale]/careers (vacancies table)
  "Clients", // Home, /[locale]/solutions and /[locale]/industries client logos
  "CaseStudies", // /[locale]/case-studies (every case study, full story fields)
  "Solutions", // /[locale]/solutions and /managed-branch-retail (every service: card fields)
  "Industries", // /[locale]/industries (every industry: card fields)
  "HomeSettings", // Home hero, stats rail and section headings (Home Settings options page)
  "Hubs", // /[locale]/case-studies, /[locale]/industries and /[locale]/solutions hub intro, heading, metadata description and closing CTA band
  "SiteSettings", // layout footer + /[locale]/contact (contact details, social links)
  "DefaultSocialImage", // root metadata: default Open Graph / Twitter image
  "LegalPageByUri", // /[locale]/privacy-policy and /[locale]/terms-and-conditions
  "NavigationMenu", // layout header, footer and legal menus (one request per menu)
  "AboutPage", // /[locale]/about business sections (hero, who we are, accountability, scale, credentials, vision, capability, leadership, closing CTA)
  "CareersPage", // /[locale]/careers editorial sections (hero, capability, why join, traits, closing CTA); the vacancies table keeps "Careers"
  "CompanyProfile", // /[locale]/about company documents (EN/AR profile files, heading, intro)
];

/**
 * Stub log lines (tests/support/cms-stub/server.mjs):
 *   `POST /graphql op=<Operation>`  a GraphQL request
 *   `GET /stub-media/<file>`        an image the server fetched for next/image
 */
export function isAllowedCmsLogLine(line: string): boolean {
  const graphql = /^POST \/graphql op=(\w+)$/.exec(line);
  if (graphql) return ALLOWED_CMS_OPERATIONS.includes(graphql[1]);
  return /^GET \/stub-media\/[\w.-]+$/.test(line);
}
