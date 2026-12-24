import { stripHtml } from "@/lib/content-adapters";
import { wpFetch, wpNodes } from "./client";
import {
  SERVICE_BY_URI,
  SERVICES_LIST,
  CASE_STUDY_BY_URI,
  SOLUTION_BY_URI,
  INDUSTRY_BY_URI,
  CLIENTS,
  HUBS,
  ORDER_BY_MENU_ORDER,
  HOME_SETTINGS,
  ABOUT_PAGE,
  CAREERS,
  CAREERS_PAGE,
  POSTS,
  POST_BY_SLUG,
  COMPANY_PROFILE,
  SITE_SETTINGS,
  INSIGHTS_LIST,
  INSIGHT_BY_URI,
  INSIGHT_TYPES,
  INSIGHT_TOPICS,
  INSIGHT_TYPE_INSIGHTS,
  INSIGHT_TOPIC_INSIGHTS,
  DEFAULT_SOCIAL_IMAGE,
} from "./queries";
import {
  normalizeService,
  normalizeCaseStudy,
  normalizeSolution,
  normalizeIndustry,
  normalizeImage,
  normalizeClient,
  normalizeCareer,
  normalizePostListItem,
  normalizePost,
  normalizeCompanyProfile,
  normalizeSiteSettings,
  normalizeDefaultSocialImage,
  normalizeInsight,
  normalizeInsightPage,
  normalizeInsightTermSummary,
  type RawInsight,
  type RawInsightConnection,
} from "./normalize";
import type {
  Service,
  ServiceListItem,
  CaseStudy,
  Solution,
  Industry,
  IndustryListItem,
  Client,
  Hubs,
  HubFaq,
  Career,
  Post,
  PostListItem,
  PostCard,
  CompanyProfile,
  SiteSettings,
  CursorPage,
  Insight,
  InsightListItem,
  InsightTaxonomy,
  InsightTermListing,
  InsightTermSummary,
} from "./types";

/**
 * Locale handling (handover §7: "build routing so it can take a locale").
 *
 * The WPML layer is not configured yet, but the seed already carries /ar/…
 * translations and WPGraphQL accepts `where: { language: EN }` (verified live).
 * Every fetcher takes a `locale` and:
 *  - listings/hubs filter server-side by language;
 *  - single-by-URI fetchers accept the locale-stripped URI (e.g.
 *    "/services/contact-centre-outsourcing/") so routes stay identical across
 *    locales once WPML lands; when `locale === "ar"` today the Arabic seed
 *    entries are addressable by their /ar/… URIs.
 */

export type WpLocale = "en" | "ar";

function languageFilter(locale: WpLocale) {
  return locale === "ar" ? "AR" : "EN";
}

/** Prepend /ar for Arabic lookups while routes stay locale-stripped. */
function uriForLocale(uri: string, locale: WpLocale) {
  const clean = uri.startsWith("/") ? uri : `/${uri}`;
  return locale === "ar" ? `/ar${clean}` : clean;
}

/* --------------------------------- Service -------------------------------- */

export async function getService(
  uri: string,
  locale: WpLocale = "en",
): Promise<Service | null> {
  const data = await wpFetch<{ service: Parameters<typeof normalizeService>[0] }>(
    SERVICE_BY_URI,
    { uri: uriForLocale(uri, locale) },
    undefined,
    { roots: ["service"] },
  );
  return normalizeService(data.service);
}

export type Paginated<T> = {
  items: T[];
  nextPage?: number | null;
};

export async function getServices(
  locale: WpLocale = "en",
  first = 12,
  after?: string,
): Promise<Paginated<ServiceListItem>> {
  const data = await wpFetch<{
    services: {
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
      nodes: {
        title: string | null;
        uri: string | null;
        pillars: { nodes: { name: string | null; slug: string | null }[] } | null;
        serviceCoreContent: { problemStatement: string | null } | null;
      }[];
    };
  }>(SERVICES_LIST, { first, after, language: languageFilter(locale) }, undefined, {
    roots: ["services"],
  });

  return {
    items: wpNodes(data.services, "services").flatMap((n) =>
      n.uri
        ? [
            {
              title: n.title ?? "",
              uri: n.uri,
              pillars: (n.pillars?.nodes ?? []).map((t) => ({
                name: t.name ?? "",
                slug: t.slug ?? "",
              })),
              problemStatement: n.serviceCoreContent?.problemStatement ?? null,
            },
          ]
        : [],
    ),
    nextPage: data.services.pageInfo?.hasNextPage ? 1 : null,
    // endCursor carried through for infinite cursors if needed:
    ...(data.services.pageInfo?.hasNextPage
      ? { endCursor: data.services.pageInfo.endCursor }
      : {}),
  } as Paginated<ServiceListItem> & { endCursor?: string | null };
}

/* ------------------------------- Case study ------------------------------- */

/**
 * CMS order: `menuOrder` ascending (null = 0, the WordPress default); equal
 * values keep the CMS response order (stable). Same rule as `lib/clients.ts`.
 */
export function sortByMenuOrder<T extends { menuOrder: number | null }>(items: T[]): T[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => (a.item.menuOrder ?? 0) - (b.item.menuOrder ?? 0) || a.index - b.index)
    .map(({ item }) => item);
}

export async function getCaseStudy(
  uri: string,
  locale: WpLocale = "en",
): Promise<CaseStudy | null> {
  const data = await wpFetch<{
    caseStudy: Parameters<typeof normalizeCaseStudy>[0];
  }>(CASE_STUDY_BY_URI, { uri: uriForLocale(uri, locale) }, undefined, {
    roots: ["caseStudy"],
  });
  return normalizeCaseStudy(data.caseStudy);
}

/**
 * Case studies listing, optionally filtered by industrySectors slug
 * (handover §6 test pass).
 *
 * NOTE (backend gap, report per handover §9): the live schema does NOT expose
 * a where-arg for filtering case studies by the industrySectors taxonomy
 * (verified — `taxQuery` and taxonomy-named args are both absent from
 * RootQueryToCaseStudyConnectionWhereArgs). Filtering therefore happens
 * client-side on the returned nodes; when the backend adds the where-arg,
 * move it into the query and drop the local filter.
 */
export async function getCaseStudies(
  locale: WpLocale = "en",
  sectorSlug?: string,
  first = 50,
): Promise<Paginated<CaseStudy>> {
  const data = await wpFetch<{
    caseStudies: { nodes: Parameters<typeof normalizeCaseStudy>[0][] };
  }>(
    /* GraphQL */ `
      query CaseStudies($first: Int, $language: LanguageCodeFilterEnum) {
        caseStudies(first: $first, where: { language: $language }) {
          nodes {
            title
            uri
            menuOrder
            industrySectors {
              nodes {
                name
                slug
              }
            }
            caseStudyCoreContent {
              featuredResult
              resultMetric
              clientName
              engagementLength
              scale
              heroMetrics {
                metric
                measure
              }
              heroImage {
                node {
                  sourceUrl
                  altText
                }
              }
              challenge
              approach
              approachRows {
                label
                text
              }
              results {
                measure
                before
                after
                unit
              }
              clientQuote
              quoteName
              quoteTitle
              quoteOrganisation
              ctaHeading
              ctaDescription
              ctaLabel
              ctaUrl
              relatedServices {
                nodes {
                  ... on Service {
                    title
                    uri
                  }
                }
              }
            }
          }
        }
      }
    `,
    { first, language: languageFilter(locale) },
    undefined,
    { roots: ["caseStudies"] },
  );

  const items = sortByMenuOrder(
    wpNodes(data.caseStudies, "caseStudies").flatMap((n) => normalizeCaseStudy(n) ?? []),
  );

  // Client-side sector filter until the backend exposes the where-arg.
  const filtered = sectorSlug
    ? items.filter((item) => item.industrySectors.some((t) => t.slug === sectorSlug))
    : items;

  return { items: filtered, nextPage: null };
}

/* ---------------------------- Solution / pillar --------------------------- */

export async function getSolution(
  uri: string,
  locale: WpLocale = "en",
): Promise<Solution | null> {
  const data = await wpFetch<{
    solution: Parameters<typeof normalizeSolution>[0];
  }>(SOLUTION_BY_URI, { uri: uriForLocale(uri, locale) }, undefined, {
    roots: ["solution"],
  });
  return normalizeSolution(data.solution);
}

export async function getSolutions(
  locale: WpLocale = "en",
  first = 50,
): Promise<Paginated<Solution>> {
  const data = await wpFetch<{
    solutions: {
      nodes: Parameters<typeof normalizeSolution>[0][];
    };
  }>(
    /* GraphQL */ `
      query Solutions($first: Int, $language: LanguageCodeFilterEnum) {
        solutions(first: $first, where: { language: $language, ${ORDER_BY_MENU_ORDER} }) {
          nodes {
            title
            uri
            menuOrder
            featuredImage {
              node {
                sourceUrl
                altText
              }
            }
            solutionContent {
              icon {
                node {
                  sourceUrl
                  altText
                }
              }
              pillarLabel
              serviceFamily
              serviceHeadline
              serviceSummary
              problemStatement
              services {
                service
              }
              ctaLabel
              ctaUrl
            }
          }
        }
      }
    `,
    { first, language: languageFilter(locale) },
    undefined,
    { roots: ["solutions"] },
  );
  return { items: wpNodes(data.solutions, "solutions").flatMap((n) => normalizeSolution(n) ?? []), nextPage: null };
}

/* -------------------------------- Industry -------------------------------- */

export async function getIndustry(
  uri: string,
  locale: WpLocale = "en",
): Promise<Industry | null> {
  const data = await wpFetch<{
    industry: Parameters<typeof normalizeIndustry>[0];
  }>(INDUSTRY_BY_URI, { uri: uriForLocale(uri, locale) }, undefined, {
    roots: ["industry"],
  });
  return normalizeIndustry(data.industry);
}

export async function getIndustries(
  locale: WpLocale = "en",
  first = 100,
): Promise<Paginated<IndustryListItem>> {
  type RawMedia = { node?: { sourceUrl?: string | null; altText?: string | null } | null } | null;
  const data = await wpFetch<{
    industries: {
      nodes: {
        databaseId: number | null;
        menuOrder: number | null;
        title: string | null;
        uri: string | null;
        featuredImage: RawMedia;
        industryCoreContent: {
          industryHeadline: string | null;
          sectorIcon: RawMedia;
          industryIntro: string | null;
          heroImage: RawMedia;
          ctaLabel: string | null;
          ctaUrl: string | null;
          procurementItems: { itemTitle: string | null }[] | null;
        } | null;
      }[];
    };
  }>(
    /* GraphQL */ `
      query Industries($first: Int, $language: LanguageCodeFilterEnum) {
        industries(first: $first, where: { language: $language, ${ORDER_BY_MENU_ORDER} }) {
          nodes {
            databaseId
            menuOrder
            title
            uri
            featuredImage {
              node {
                sourceUrl
                altText
              }
            }
            industryCoreContent {
              industryHeadline
              sectorIcon {
                node {
                  sourceUrl
                  altText
                }
              }
              industryIntro
              heroImage {
                node {
                  sourceUrl
                  altText
                }
              }
              ctaLabel
              ctaUrl
              procurementItems {
                itemTitle
              }
            }
          }
        }
      }
    `,
    { first, language: languageFilter(locale) },
    undefined,
    { roots: ["industries"] },
  );
  return {
    items: wpNodes(data.industries, "industries").flatMap((n) => {
      if (!n.uri) return [];
      const core = n.industryCoreContent;
      return [
        {
          databaseId: n.databaseId ?? 0,
          menuOrder: n.menuOrder ?? null,
          headline: core?.industryHeadline ?? null,
          icon: normalizeImage(core?.sectorIcon),
          title: n.title ?? "",
          uri: n.uri,
          intro: core?.industryIntro ?? null,
          image: normalizeImage(core?.heroImage),
          featuredImage: normalizeImage(n.featuredImage),
          cta: { label: core?.ctaLabel ?? null, url: core?.ctaUrl ?? null },
          procurementTitles: (core?.procurementItems ?? []).map((p) => p.itemTitle ?? ""),
        },
      ];
    }),
    nextPage: null,
  };
}

/* --------------------------------- Clients -------------------------------- */

export async function getClients(locale: WpLocale = "en"): Promise<Client[]> {
  const data = await wpFetch<{ clients: { nodes: Parameters<typeof normalizeClient>[0][] } }>(
    CLIENTS,
    { language: languageFilter(locale) },
    undefined,
    { roots: ["clients"] },
  );
  return wpNodes(data.clients, "clients").flatMap((n) => normalizeClient(n) ?? []);
}

/* ---------------------------- Hubs / options ------------------------------ */

/**
 * Hub/options content. The Hubs query is locale-neutral (one shared cache
 * entry): English lives in the base groups, Arabic in the `*Ar` option groups
 * (`caseStudiesHubAr`, `industriesHubAr`, `solutionsHubAr`; verified live).
 * `locale` picks the group. Arabic fields are never filled from English: an
 * empty or blank Arabic value resolves to "" / null (no documented fallback
 * exists), so the consumer decides what an unset field means.
 */
type RawCtaHub = {
  hubHeading?: string | null;
  hubHeadingLead?: string | null;
  hubHeadingAccent?: string | null;
  hubIntro?: string | null;
  ctaHeading?: string | null;
  ctaDescription?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  differ?: RawDiffer | null;
  faq?: RawFaq | null;
};
type RawCtaHubAr = {
  hubHeadingAr?: string | null;
  hubHeadingLeadAr?: string | null;
  hubHeadingAccentAr?: string | null;
  hubIntroAr?: string | null;
  ctaHeadingAr?: string | null;
  ctaDescriptionAr?: string | null;
  ctaLabelAr?: string | null;
  ctaUrlAr?: string | null;
  differAr?: RawDiffer | null;
  faqAr?: RawFaq | null;
};
type RawFaq = { heading?: string | null; items?: { question?: string | null; answer?: string | null }[] | null };
type RawDiffer = {
  heading?: string | null;
  description?: string | null;
  items?: { title?: string | null; description?: string | null }[] | null;
};
type RawButtons = {
  titleLead?: string | null;
  titleAccent?: string | null;
  heading?: string | null;
  description?: string | null;
  primaryLabel?: string | null;
  primaryUrl?: string | null;
  secondaryLabel?: string | null;
  secondaryUrl?: string | null;
};

const pickText = (value: string | null | undefined) => value?.trim() || null;

/** A FAQ repeater: rows missing a question or an answer are dropped (nothing is invented). */
function hubFaq(raw: RawFaq | null | undefined): HubFaq {
  return {
    heading: pickText(raw?.heading),
    items: (raw?.items ?? []).flatMap((i) => {
      const question = pickText(i?.question);
      const answer = pickText(i?.answer);
      return question && answer ? [{ question, answer }] : [];
    }),
  };
}

function hubButtons(raw: RawButtons | null | undefined) {
  return {
    primary: { label: pickText(raw?.primaryLabel), url: pickText(raw?.primaryUrl) },
    secondary: { label: pickText(raw?.secondaryLabel), url: pickText(raw?.secondaryUrl) },
  };
}

function ctaHub(en: RawCtaHub | null | undefined, ar: RawCtaHubAr | null | undefined, locale: WpLocale) {
  const pick = pickText;
  const isAr = locale === "ar";
  return {
    heading: pick(isAr ? ar?.hubHeadingAr : en?.hubHeading) ?? "",
    intro: pick(isAr ? ar?.hubIntroAr : en?.hubIntro) ?? "",
    ctaHeading: pick(isAr ? ar?.ctaHeadingAr : en?.ctaHeading),
    description: pick(isAr ? ar?.ctaDescriptionAr : en?.ctaDescription),
    label: pick(isAr ? ar?.ctaLabelAr : en?.ctaLabel),
    url: pick(isAr ? ar?.ctaUrlAr : en?.ctaUrl),
  };
}

function industriesHub(en: RawCtaHub | null | undefined, ar: RawCtaHubAr | null | undefined, locale: WpLocale): Hubs["industries"] {
  const isAr = locale === "ar";
  const differ = isAr ? ar?.differAr : en?.differ;
  return {
    ...ctaHub(en, ar, locale),
    headingLead: pickText(isAr ? ar?.hubHeadingLeadAr : en?.hubHeadingLead),
    headingAccent: pickText(isAr ? ar?.hubHeadingAccentAr : en?.hubHeadingAccent),
    differ: {
      heading: pickText(differ?.heading),
      description: pickText(differ?.description),
      items: (differ?.items ?? []).flatMap((i) => {
        const title = pickText(i?.title);
        const description = pickText(i?.description);
        return title && description ? [{ title, description }] : [];
      }),
    },
    faq: hubFaq(isAr ? ar?.faqAr : en?.faq),
  };
}

export async function getHubs(locale: WpLocale = "en"): Promise<Hubs> {
  const data = await wpFetch<{
    caseStudiesSettings: {
      caseStudiesHub: RawCtaHub | null;
      caseStudiesHubAr?: RawCtaHubAr | null;
    } | null;
    industriesHubSettings: {
      industriesHub: RawCtaHub | null;
      industriesHubAr?: RawCtaHubAr | null;
    } | null;
    solutionsSettings: {
      solutionsHubSettings: {
        solutionsHeading: string | null;
        solutionsIntro: string | null;
        hero?: RawButtons | null;
        partnerCta?: RawButtons | null;
        faq?: RawFaq | null;
      } | null;
      solutionsHubAr?: {
        solutionsHeadingAr: string | null;
        solutionsIntroAr: string | null;
        heroAr?: RawButtons | null;
        partnerCtaAr?: RawButtons | null;
        faqAr?: RawFaq | null;
      } | null;
    } | null;
  }>(HUBS, {}, undefined, {
    roots: ["caseStudiesSettings", "industriesHubSettings", "solutionsSettings"],
  });

  const sol = data.solutionsSettings?.solutionsHubSettings;
  const solAr = data.solutionsSettings?.solutionsHubAr;
  const isAr = locale === "ar";
  const pick = (value: string | null | undefined) => value?.trim() ?? "";
  // Arabic reads only the Arabic group; English only the English one. Never mixed.
  const hero = isAr ? solAr?.heroAr : sol?.hero;
  const partnerCta = isAr ? solAr?.partnerCtaAr : sol?.partnerCta;

  return {
    caseStudies: {
      ...ctaHub(
        data.caseStudiesSettings?.caseStudiesHub,
        data.caseStudiesSettings?.caseStudiesHubAr,
        locale,
      ),
      headingAccent: pickText(
        isAr
          ? data.caseStudiesSettings?.caseStudiesHubAr?.hubHeadingAccentAr
          : data.caseStudiesSettings?.caseStudiesHub?.hubHeadingAccent,
      ),
    },
    industries: industriesHub(
      data.industriesHubSettings?.industriesHub,
      data.industriesHubSettings?.industriesHubAr,
      locale,
    ),
    solutions: {
      heading: pick(isAr ? solAr?.solutionsHeadingAr : sol?.solutionsHeading),
      intro: pick(isAr ? solAr?.solutionsIntroAr : sol?.solutionsIntro),
      hero: {
        titleLead: pickText(hero?.titleLead),
        titleAccent: pickText(hero?.titleAccent),
        description: pickText(hero?.description),
        ...hubButtons(hero),
      },
      partnerCta: {
        heading: pickText(partnerCta?.heading),
        description: pickText(partnerCta?.description),
        ...hubButtons(partnerCta),
      },
      faq: hubFaq(isAr ? solAr?.faqAr : sol?.faq),
    },
  };
}

/* ------------------------------ Home Settings ----------------------------- */

export type RawHomeMedia = {
  node?: { sourceUrl?: string | null; altText?: string | null } | null;
} | null;
export type RawHomeHero = {
  headlineLead?: string | null;
  headlineAccent?: string | null;
  description?: string | null;
  image?: RawHomeMedia;
  imageAlt?: string | null;
  primaryLabel?: string | null;
  primaryUrl?: string | null;
  secondaryLabel?: string | null;
  secondaryUrl?: string | null;
};
export type RawHomeStat = { value?: string | null; unit?: string | null; label?: string | null };
export type RawHomeSection = {
  eyebrow?: string | null;
  title?: string | null;
  description?: string | null;
};
export type RawHomeLanguage = {
  hero?: RawHomeHero | null;
  stats?: RawHomeStat[] | null;
  clientsSection?: RawHomeSection | null;
  whatWeDoSection?: RawHomeSection | null;
  industriesSection?: RawHomeSection | null;
  partnersSection?: RawHomeSection | null;
};
export type RawHomeSettings = { en: RawHomeLanguage | null; ar: RawHomeLanguage | null };

/**
 * Raw Home Settings for both languages, with the Arabic `…Ar` groups renamed to
 * the English group names so one mapper serves both. No merging: each language
 * keeps only its own values. Rejects (never resolves empty) when the CMS fails;
 * a missing `homeSettings` object resolves with both languages `null`.
 */
export async function getHomeSettings(): Promise<RawHomeSettings> {
  const data = await wpFetch<{
    homeSettings: {
      homePage: RawHomeLanguage | null;
      homePageAr: {
        heroAr?: RawHomeHero | null;
        statsAr?: RawHomeStat[] | null;
        clientsSectionAr?: RawHomeSection | null;
        whatWeDoSectionAr?: RawHomeSection | null;
        industriesSectionAr?: RawHomeSection | null;
        partnersSectionAr?: RawHomeSection | null;
      } | null;
    } | null;
  }>(HOME_SETTINGS, {}, undefined, { roots: ["homeSettings"] });

  const root = data.homeSettings;
  const ar = root?.homePageAr;
  return {
    en: root?.homePage ?? null,
    ar: ar
      ? {
          hero: ar.heroAr,
          stats: ar.statsAr,
          clientsSection: ar.clientsSectionAr,
          whatWeDoSection: ar.whatWeDoSectionAr,
          industriesSection: ar.industriesSectionAr,
          partnersSection: ar.partnersSectionAr,
        }
      : null,
  };
}

/* ------------------------------- About page ------------------------------- */

export type RawAboutMedia = {
  node?: {
    sourceUrl?: string | null;
    mediaItemUrl?: string | null;
    altText?: string | null;
    mimeType?: string | null;
    /** Requested for Leadership photos only, like `portrait`. */
    mediaDetails?: { width?: number | null; height?: number | null } | null;
    /** Media-level flag, off by default: the editor approved this file as a transparent cut-out. */
    portrait?: { photoIsCutout?: boolean | null } | null;
  } | null;
} | null;
export type RawAboutLanguage = {
  hero?: { eyebrow?: string | null; title?: string | null; description?: string | null; poster?: RawAboutMedia; video?: RawAboutMedia } | null;
  whoWeAre?: { heading?: string | null; body?: string | null; highlights?: { text?: string | null }[] | null; image?: RawAboutMedia } | null;
  accountability?: { heading?: string | null; intro?: string | null; items?: { title?: string | null; description?: string | null }[] | null } | null;
  scale?: { heading?: string | null; description?: string | null; items?: { value?: string | null; label?: string | null }[] | null } | null;
  credentials?: {
    heading?: string | null;
    description?: string | null;
    items?: { title?: string | null; issuer?: string | null; description?: string | null; logo?: RawAboutMedia }[] | null;
  } | null;
  vision?: { heading?: string | null; statement?: string | null; pillars?: { title?: string | null; description?: string | null }[] | null } | null;
  capability?: { heading?: string | null; intro?: string | null; items?: { title?: string | null; description?: string | null }[] | null } | null;
  leadership?: {
    heading?: string | null;
    intro?: string | null;
    members?: {
      name?: string | null;
      role?: string | null;
      bio?: string | null;
      photo?: RawAboutMedia;
      /** ACF select (`board` / `ceo` / `executive`): WPGraphQL returns a list. */
      group?: string[] | string | null;
    }[] | null;
    /** Hides the whole section for this language. */
    hideSection?: boolean | null;
  } | null;
  closingCta?: {
    heading?: string | null;
    description?: string | null;
    primaryLabel?: string | null;
    primaryUrl?: string | null;
    secondaryLabel?: string | null;
    secondaryUrl?: string | null;
  } | null;
};
export type RawAboutPage = { en: RawAboutLanguage | null; ar: RawAboutLanguage | null };

const AR_GROUPS = [
  "hero",
  "whoWeAre",
  "accountability",
  "scale",
  "credentials",
  "vision",
  "capability",
  "leadership",
  "closingCta",
] as const;

/**
 * Raw About page for both languages (`aboutSettings.aboutPage` / `aboutPageAr`),
 * with the Arabic `…Ar` groups renamed to the English group names so one mapper
 * serves both. No merging: each language keeps only its own values. Rejects when
 * the CMS fails; a missing `aboutSettings` resolves with both languages `null`.
 */
export async function getAboutPage(): Promise<RawAboutPage> {
  const data = await wpFetch<{
    aboutSettings: {
      aboutPage: RawAboutLanguage | null;
      aboutPageAr: Record<string, unknown> | null;
    } | null;
  }>(ABOUT_PAGE, {}, undefined, { roots: ["aboutSettings"] });

  const root = data.aboutSettings;
  const ar = root?.aboutPageAr;
  return {
    en: root?.aboutPage ?? null,
    ar: ar
      ? (Object.fromEntries(AR_GROUPS.map((g) => [g, ar[`${g}Ar`] ?? null])) as RawAboutLanguage)
      : null,
  };
}

/* ------------------------------ Careers page ------------------------------ */

export type RawCareersTitled = { title?: string | null; description?: string | null };
export type RawCareersLanguage = {
  hero?: { eyebrow?: string | null; title?: string | null; description?: string | null; image?: RawAboutMedia } | null;
  capability?: { heading?: string | null; intro?: string | null; items?: RawCareersTitled[] | null } | null;
  whyJoin?: {
    heading?: string | null;
    intro?: string | null;
    benefits?: { benefitTitle?: string | null; benefitDescription?: string | null; icon?: RawAboutMedia }[] | null;
  } | null;
  traits?: { heading?: string | null; intro?: string | null; items?: RawCareersTitled[] | null } | null;
  closingCta?: {
    heading?: string | null;
    description?: string | null;
    primaryLabel?: string | null;
    primaryUrl?: string | null;
    secondaryLabel?: string | null;
    secondaryUrl?: string | null;
  } | null;
};
export type RawCareersPage = { en: RawCareersLanguage | null; ar: RawCareersLanguage | null };

const CAREERS_AR_GROUPS = ["hero", "capability", "whyJoin", "traits", "closingCta"] as const;

/**
 * Raw Careers page for both languages (`careersSettings.careersPage` /
 * `careersPageAr`), with the Arabic `…Ar` groups renamed to the English group
 * names so one mapper serves both. No merging. Rejects when the CMS fails; a
 * missing `careersSettings` resolves with both languages `null`.
 */
export async function getCareersPage(): Promise<RawCareersPage> {
  const data = await wpFetch<{
    careersSettings: {
      careersPage: RawCareersLanguage | null;
      careersPageAr: Record<string, unknown> | null;
    } | null;
  }>(CAREERS_PAGE, {}, undefined, { roots: ["careersSettings"] });

  const root = data.careersSettings;
  const ar = root?.careersPageAr;
  return {
    en: root?.careersPage ?? null,
    ar: ar
      ? (Object.fromEntries(CAREERS_AR_GROUPS.map((g) => [g, ar[`${g}Ar`] ?? null])) as RawCareersLanguage)
      : null,
  };
}

/* --------------------------------- Careers -------------------------------- */

export async function getCareers(locale: WpLocale = "en"): Promise<Career[]> {
  const data = await wpFetch<{
    careers: { nodes: Parameters<typeof normalizeCareer>[0][] };
  }>(CAREERS, { language: languageFilter(locale) }, undefined, { roots: ["careers"] });
  return wpNodes(data.careers, "careers").flatMap((n) => normalizeCareer(n) ?? []);
}

/* ----------------------------- Blog / insights ---------------------------- */

export async function getPosts(
  locale: WpLocale = "en",
  first = 100,
): Promise<PostListItem[]> {
  const data = await wpFetch<{
    posts: { nodes: Parameters<typeof normalizePostListItem>[0][] };
  }>(POSTS, { first, language: languageFilter(locale) }, undefined, { roots: ["posts"] });
  return wpNodes(data.posts, "posts").flatMap((n) => normalizePostListItem(n) ?? []);
}

/**
 * The newest `first` posts reduced to teaser cards: the CMS is asked for only
 * that many, and only the card fields (first category) are kept, so the result
 * is small enough to dehydrate into a page.
 */
/** Longest teaser excerpt carried to the browser; the card clamps it to two lines. */
const CARD_EXCERPT_MAX = 160;

function cardExcerpt(html: string | null): string | null {
  const text = stripHtml(html);
  if (!text) return null;
  return text.length > CARD_EXCERPT_MAX ? `${text.slice(0, CARD_EXCERPT_MAX).trimEnd()}…` : text;
}

export async function getLatestPostCards(
  locale: WpLocale = "en",
  first = 3,
): Promise<PostCard[]> {
  const posts = await getPosts(locale, first);
  return posts.slice(0, first).map(({ title, slug, image, categories, date, excerpt }) => ({
    title,
    slug,
    image,
    categories: categories.slice(0, 1),
    date,
    excerpt: cardExcerpt(excerpt),
  }));
}

export async function getPost(slug: string): Promise<Post | null> {
  const data = await wpFetch<{ post: Parameters<typeof normalizePost>[0] }>(
    POST_BY_SLUG,
    { id: slug },
    undefined,
    { roots: ["post"] },
  );
  return normalizePost(data.post);
}

/* --------------------- Company profile (About downloads) ------------------ */

export async function getCompanyProfile(): Promise<CompanyProfile> {
  const data = await wpFetch<Parameters<typeof normalizeCompanyProfile>[0]>(
    COMPANY_PROFILE,
    {},
    undefined,
    { roots: ["aboutSettings"] },
  );
  return normalizeCompanyProfile(data);
}

/* ----------------------- Site settings (contact + social) ----------------------- */

/** Seconds the site settings stay fresh; they change rarely, so cache longer than content. */
export const SITE_SETTINGS_REVALIDATE = 3600;

export async function getSiteSettings(locale: WpLocale = "en"): Promise<SiteSettings> {
  const data = await wpFetch<Parameters<typeof normalizeSiteSettings>[0]>(
    SITE_SETTINGS,
    {},
    SITE_SETTINGS_REVALIDATE,
    { roots: ["siteSettings"] },
  );
  return normalizeSiteSettings(data, locale);
}

/** Default social image URL from the CMS SEO settings, or null when unusable. */
export async function getDefaultSocialImage(): Promise<string | null> {
  const data = await wpFetch<Parameters<typeof normalizeDefaultSocialImage>[0]>(
    DEFAULT_SOCIAL_IMAGE,
    {},
    SITE_SETTINGS_REVALIDATE,
    { roots: ["seo"] },
  );
  return normalizeDefaultSocialImage(data);
}

/* --------------------------- Insights (`insight` CPT) -------------------------- */

/** Default page size of the Insights hub (matches the CMS contract examples). */
export const INSIGHTS_PAGE_SIZE = 12;

/**
 * Locale-correct URI lookup. Arabic URIs carry the `/ar` segment; an already
 * prefixed URI is not prefixed twice. An English lookup is sent as given, so an
 * `/ar/…` URI with `locale: "en"` still addresses the Arabic record and is then
 * rejected by the language check instead of being rewritten to its English twin.
 */
function insightLookupUri(uri: string, locale: WpLocale) {
  const clean = uri.startsWith("/") ? uri : `/${uri}`;
  return locale === "ar" && !/^\/ar(\/|$)/.test(clean) ? `/ar${clean}` : clean;
}

/**
 * Newest-first Insights of ONE language (`where.language`), cursor-paginated.
 * Pass the previous page's `endCursor` as `after`. An Arabic request never
 * falls back to English: until Arabic records exist the page is simply empty.
 */
export async function getInsights(
  locale: WpLocale = "en",
  first = INSIGHTS_PAGE_SIZE,
  after?: string,
): Promise<CursorPage<InsightListItem>> {
  const data = await wpFetch<{ insights: RawInsightConnection }>(
    INSIGHTS_LIST,
    { first, after, language: languageFilter(locale) },
    undefined,
    { roots: ["insights"] },
  );
  return normalizeInsightPage(data.insights, wpNodes(data.insights, "insights"), locale);
}

/**
 * One Insight by its authoritative CMS URI. Resolves `null` when the CMS has no
 * such record OR the record found is not in `locale` (see `normalizeInsight`).
 */
export async function getInsight(
  uri: string,
  locale: WpLocale = "en",
): Promise<Insight | null> {
  const data = await wpFetch<{ insight: RawInsight | null }>(
    INSIGHT_BY_URI,
    { uri: insightLookupUri(uri, locale) },
    undefined,
    { roots: ["insight"] },
  );
  return normalizeInsight(data.insight, locale);
}

/**
 * Insight taxonomies. Terms are language-neutral in the CMS today (a
 * `where: { language }` filter returns nothing and `language` on a term errors),
 * so no language is sent and the fetchers take no locale (like `getHubs`). The
 * query keys still carry the locale; a filter belongs here once the backend
 * assigns term languages.
 */
async function getInsightTermList(
  query: string,
  root: "insightTypes" | "insightTopics",
): Promise<InsightTermSummary[]> {
  const data = await wpFetch<
    Record<
      typeof root,
      { nodes: { name: string | null; slug: string | null; count: number | null }[] }
    >
  >(query, {}, undefined, { roots: [root] });
  return wpNodes(data[root], root).flatMap((n) => normalizeInsightTermSummary(n) ?? []);
}

export async function getInsightTypes(): Promise<InsightTermSummary[]> {
  return getInsightTermList(INSIGHT_TYPES, "insightTypes");
}

export async function getInsightTopics(): Promise<InsightTermSummary[]> {
  return getInsightTermList(INSIGHT_TOPICS, "insightTopics");
}

/**
 * Insights of one term, queried from the term side (WPGraphQL has no `taxQuery`).
 * That connection cannot filter by language, so records of other languages are
 * dropped from each page: a page may hold fewer than `first` items while
 * `hasNextPage` is still true. Resolves `null` for an unknown term slug.
 */
export async function getInsightsByTerm(
  taxonomy: InsightTaxonomy,
  slug: string,
  locale: WpLocale = "en",
  first = INSIGHTS_PAGE_SIZE,
  after?: string,
): Promise<InsightTermListing | null> {
  const root = taxonomy === "type" ? "insightType" : "insightTopic";
  const data = await wpFetch<
    Record<
      typeof root,
      | ({ name: string | null; slug: string | null; count: number | null } & {
          insights: RawInsightConnection;
        })
      | null
    >
  >(
    taxonomy === "type" ? INSIGHT_TYPE_INSIGHTS : INSIGHT_TOPIC_INSIGHTS,
    { slug, first, after },
    undefined,
    { roots: [root] },
  );
  const raw = data[root];
  const term = normalizeInsightTermSummary(raw);
  if (!raw || !term) return null;
  return {
    term,
    page: normalizeInsightPage(raw.insights, wpNodes(raw.insights, `${root}.insights`), locale),
  };
}
