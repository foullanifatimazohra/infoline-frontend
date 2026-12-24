/**
 * GraphQL documents, verbatim from the handover §5 (plus listing/hub variants
 * verified against the live endpoint). Field/type names are frozen per §8 —
 * if the backend announces a change, it changes here first.
 */

/**
 * The one ordering rule for Solutions and Industries (Backend contract, 2026-11-15):
 * the Content Team sets WordPress `menu_order`. Every list query interpolates this
 * argument, so the catalogue, the hero index, the anchors, the Homepage highlights
 * and the Industries cards can never be sorted differently; nothing re-sorts on the client.
 */
export const ORDER_BY_MENU_ORDER = "orderby: { field: MENU_ORDER, order: ASC }";

/** One `{ heading items { question answer } }` group, shared by the hub FAQ fields. */
const HUB_FAQ = /* GraphQL */ `{
          heading
          items {
            question
            answer
          }
        }`;

/** The two buttons shared by the Solutions hub hero and partner CTA groups. */
const HUB_BUTTONS = /* GraphQL */ `
          primaryLabel
          primaryUrl
          secondaryLabel
          secondaryUrl`;

/* --------------------------------- Service -------------------------------- */

export const SERVICE_BY_URI = /* GraphQL */ `
  query ServiceByUri($uri: ID!) {
    service(id: $uri, idType: URI) {
      title
      uri
      serviceCoreContent {
        problemStatement
        serviceImage {
          node {
            sourceUrl
            altText
          }
        }
        expertCtaLabel
        expertCtaUrl
        faqCtaLabel
        faqCtaUrl
        approachSteps {
          title
          description
        }
        capabilities {
          capability
        }
      }
      serviceProof {
        results {
          result
          metricName
          clientDescription
        }
        relatedCaseStudy {
          nodes {
            ... on CaseStudy {
              title
              uri
            }
          }
        }
        faqs {
          question
          answer
        }
        ctaHeading
        ctaDescription
        ctaLabel
        ctaUrl
      }
      pillars {
        nodes {
          name
          slug
        }
      }
      sectors {
        nodes {
          name
          slug
        }
      }
    }
  }
`;

export const SERVICES_LIST = /* GraphQL */ `
  query Services($first: Int = 12, $after: String, $language: LanguageCodeFilterEnum) {
    services(first: $first, after: $after, where: { language: $language }) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        title
        uri
        pillars {
          nodes {
            name
            slug
          }
        }
        serviceCoreContent {
          problemStatement
        }
      }
    }
  }
`;

/* ------------------------------- Case study ------------------------------- */

export const CASE_STUDY_BY_URI = /* GraphQL */ `
  query CaseStudyByUri($uri: ID!) {
    caseStudy(id: $uri, idType: URI) {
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
`;

/* ---------------------------- Solution / pillar --------------------------- */

export const SOLUTION_BY_URI = /* GraphQL */ `
  query SolutionByUri($uri: ID!) {
    solution(id: $uri, idType: URI) {
      title
      uri
      menuOrder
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
`;

/* -------------------------------- Industry -------------------------------- */

export const INDUSTRY_BY_URI = /* GraphQL */ `
  query IndustryByUri($uri: ID!) {
    industry(id: $uri, idType: URI) {
      title
      uri
      industryCoreContent {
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
          itemDescription
        }
        sectorServices {
          service {
            nodes {
              ... on Service {
                title
                uri
              }
            }
          }
          serviceDescription
        }
        securityFaqs {
          question
          answer
        }
        ctaHeading
        ctaDescription
        proofMetric
        proofPoint
      }
    }
  }
`;

/* --------------------------------- Clients -------------------------------- */

export const CLIENTS = /* GraphQL */ `
  query Clients($language: LanguageCodeFilterEnum) {
    clients(
      first: 100
      where: { language: $language, orderby: [{ field: MENU_ORDER, order: ASC }] }
    ) {
      nodes {
        id
        databaseId
        slug
        title
        menuOrder
        clientDetails {
          clientType
          row
        }
        featuredImage {
          node {
            sourceUrl
            altText
          }
        }
        translations {
          databaseId
          language {
            code
          }
          featuredImage {
            node {
              sourceUrl
              altText
            }
          }
        }
      }
    }
  }
`;

/* ---------------------------- Hubs / options ------------------------------ */

/**
 * `hubHeading` is the corrected field name (CMS Revision 1, 23 Oct 2026); the
 * earlier misspelling no longer exists in the schema.
 */
export const HUBS = /* GraphQL */ `
  query Hubs {
    caseStudiesSettings {
      caseStudiesHub {
        hubHeading
        hubHeadingAccent
        hubIntro
        ctaHeading
        ctaDescription
        ctaLabel
        ctaUrl
      }
      caseStudiesHubAr {
        hubHeadingAr
        hubHeadingAccentAr
        hubIntroAr
        ctaHeadingAr
        ctaDescriptionAr
        ctaLabelAr
        ctaUrlAr
      }
    }
    industriesHubSettings {
      industriesHub {
        hubHeading
        hubHeadingLead
        hubHeadingAccent
        hubIntro
        ctaHeading
        ctaDescription
        ctaLabel
        ctaUrl
        differ {
          heading
          description
          items {
            title
            description
          }
        }
        faq ${HUB_FAQ}
      }
      industriesHubAr {
        hubHeadingAr
        hubHeadingLeadAr
        hubHeadingAccentAr
        hubIntroAr
        ctaHeadingAr
        ctaDescriptionAr
        ctaLabelAr
        ctaUrlAr
        differAr {
          heading
          description
          items {
            title
            description
          }
        }
        faqAr ${HUB_FAQ}
      }
    }
    solutionsSettings {
      solutionsHubSettings {
        solutionsHeading
        solutionsIntro
        hero {
          titleLead
          titleAccent
          description${HUB_BUTTONS}
        }
        partnerCta {
          heading
          description${HUB_BUTTONS}
        }
        faq ${HUB_FAQ}
      }
      solutionsHubAr {
        solutionsHeadingAr
        solutionsIntroAr
        heroAr {
          titleLead
          titleAccent
          description${HUB_BUTTONS}
        }
        partnerCtaAr {
          heading
          description${HUB_BUTTONS}
        }
        faqAr ${HUB_FAQ}
      }
    }
  }
`;

/* ----------------------------- Home Settings ------------------------------ */

/**
 * ACF options page "Home Settings" (live 2026-11-15). Both languages sit in one
 * root: `homePage` (EN) and `homePageAr` (AR, every group suffixed `Ar`). The
 * Arabic groups are never merged with or filled from the English ones.
 */
export const HOME_SETTINGS = /* GraphQL */ `
  query HomeSettings {
    homeSettings {
      homePage {
        hero {
          headlineLead
          headlineAccent
          description
          image {
            node {
              sourceUrl
              altText
            }
          }
          imageAlt
          primaryLabel
          primaryUrl
          secondaryLabel
          secondaryUrl
        }
        stats {
          value
          unit
          label
        }
        clientsSection {
          eyebrow
          title
          description
        }
        whatWeDoSection {
          eyebrow
          title
          description
        }
        industriesSection {
          eyebrow
          title
          description
        }
        partnersSection {
          eyebrow
          title
          description
        }
      }
      homePageAr {
        heroAr {
          headlineLead
          headlineAccent
          description
          image {
            node {
              sourceUrl
              altText
            }
          }
          imageAlt
          primaryLabel
          primaryUrl
          secondaryLabel
          secondaryUrl
        }
        statsAr {
          value
          unit
          label
        }
        clientsSectionAr {
          eyebrow
          title
          description
        }
        whatWeDoSectionAr {
          eyebrow
          title
          description
        }
        industriesSectionAr {
          eyebrow
          title
          description
        }
        partnersSectionAr {
          eyebrow
          title
          description
        }
      }
    }
  }
`;

/* --------------------------------- Careers -------------------------------- */

/**
 * Careers CPT. Only `location`, `discipline` and `jobType` are selected: they map
 * 1:1 to the designed vacancies `Role` ({ title, discipline, location }). The
 * same ACF group `careersCoreContent` also holds page-level fields (headline,
 * cultureStatement, cultureImage, employeeVoices, benefits, portal*), but they
 * live on every vacancy record, not on a page-level object, so they are NOT
 * selected here. See docs/backend/careers-cms-handoff.md.
 */
export const CAREERS = /* GraphQL */ `
  query Careers($first: Int = 100, $language: LanguageCodeFilterEnum) {
    careers(first: $first, where: { language: $language }) {
      nodes {
        databaseId
        title
        uri
        slug
        careersCoreContent {
          location
          discipline
          jobType
          portalLabel
          portalUrl
        }
      }
    }
  }
`;

/* ----------------------------- Blog / insights ---------------------------- */

export const POSTS = /* GraphQL */ `
  query Posts($first: Int = 100, $language: LanguageCodeFilterEnum) {
    posts(first: $first, where: { language: $language }) {
      nodes {
        databaseId
        title
        slug
        uri
        date
        excerpt
        featuredImage {
          node {
            sourceUrl
            altText
          }
        }
        categories {
          nodes {
            name
            slug
          }
        }
      }
    }
  }
`;

export const POST_BY_SLUG = /* GraphQL */ `
  query PostBySlug($id: ID!) {
    post(id: $id, idType: SLUG) {
      databaseId
      title
      slug
      uri
      date
      excerpt
      content
      featuredImage {
        node {
          sourceUrl
          altText
        }
      }
      categories {
        nodes {
          name
          slug
        }
      }
    }
  }
`;

/* ------------------------- Insights (`insight` CPT) ------------------------ */

/**
 * Selections verified against the Development schema (read-only introspection,
 * Revision 1 of the CMS update). Notes that shape these documents:
 *  - `where.language` exists on `insights` (Polylang) but NOT on the term-side
 *    `insights` connection, so every node asks for `language { code }` and the
 *    normalizer enforces the requested locale.
 *  - `language { code }` on `insightType` / `insightTopic` currently fails
 *    server-side, so terms never select it.
 *  - `taxQuery` does not exist: taxonomy filtering goes through the term.
 */
const INSIGHT_LIST_FIELDS = /* GraphQL */ `
  databaseId
  title
  slug
  uri
  date
  excerpt
  language {
    code
  }
  translations {
    uri
    language {
      code
    }
  }
  featuredImage {
    node {
      sourceUrl
      altText
    }
  }
  insightTypes {
    nodes {
      name
      slug
    }
  }
  insightTopics {
    nodes {
      name
      slug
    }
  }
  insightContent {
    isFeatured
  }
  eventDetails {
    eventStart
    eventEnd
    eventLocation
    eventUrl
  }
`;

export const INSIGHTS_LIST = /* GraphQL */ `
  query Insights($first: Int = 12, $after: String, $language: LanguageCodeFilterEnum) {
    insights(
      first: $first
      after: $after
      where: { language: $language, orderby: { field: DATE, order: DESC } }
    ) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        ${INSIGHT_LIST_FIELDS}
      }
    }
  }
`;

export const INSIGHT_BY_URI = /* GraphQL */ `
  query InsightByUri($uri: ID!) {
    insight(id: $uri, idType: URI) {
      ${INSIGHT_LIST_FIELDS}
      content
      seo {
        title
        metaDesc
        opengraphTitle
        opengraphDescription
      }
    }
  }
`;

export const INSIGHT_TYPES = /* GraphQL */ `
  query InsightTypes {
    insightTypes(first: 100) {
      nodes {
        name
        slug
        count
      }
    }
  }
`;

export const INSIGHT_TOPICS = /* GraphQL */ `
  query InsightTopics {
    insightTopics(first: 100) {
      nodes {
        name
        slug
        count
      }
    }
  }
`;

export const INSIGHT_TYPE_INSIGHTS = /* GraphQL */ `
  query InsightTypeInsights($slug: ID!, $first: Int = 12, $after: String) {
    insightType(id: $slug, idType: SLUG) {
      name
      slug
      count
      insights(first: $first, after: $after, where: { orderby: { field: DATE, order: DESC } }) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          ${INSIGHT_LIST_FIELDS}
        }
      }
    }
  }
`;

export const INSIGHT_TOPIC_INSIGHTS = /* GraphQL */ `
  query InsightTopicInsights($slug: ID!, $first: Int = 12, $after: String) {
    insightTopic(id: $slug, idType: SLUG) {
      name
      slug
      count
      insights(first: $first, after: $after, where: { orderby: { field: DATE, order: DESC } }) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          ${INSIGHT_LIST_FIELDS}
        }
      }
    }
  }
`;

/* ------------------------------- About page ------------------------------- */

/**
 * `aboutSettings.aboutPage` (EN) and `aboutSettings.aboutPageAr` (AR; every
 * group suffixed `Ar`), live 2026-11-18; Leadership `hideSection` and `members.group`
 * verified live 2026-12-23 and the photo `portrait.photoIsCutout` 2026-12-24. No field
 * here is assumed. The Arabic groups are never merged with the English.
 */
export const ABOUT_PAGE = /* GraphQL */ `
  query AboutPage {
    aboutSettings {
      aboutPage {
        hero { eyebrow title description poster { node { sourceUrl mediaItemUrl altText mimeType } } video { node { sourceUrl mediaItemUrl altText mimeType } } }
        whoWeAre { heading body highlights { text } image { node { sourceUrl mediaItemUrl altText mimeType } } }
        accountability { heading intro items { title description } }
        scale { heading description items { value label } }
        credentials { heading description items { title issuer description logo { node { sourceUrl mediaItemUrl altText mimeType } } } }
        vision { heading statement pillars { title description } }
        capability { heading intro items { title description } }
        leadership { hideSection heading intro members { name role group bio photo { node { sourceUrl mediaItemUrl altText mimeType mediaDetails { width height } portrait { photoIsCutout } } } } }
        closingCta { heading description primaryLabel primaryUrl secondaryLabel secondaryUrl }
      }
      aboutPageAr {
        heroAr { eyebrow title description poster { node { sourceUrl mediaItemUrl altText mimeType } } video { node { sourceUrl mediaItemUrl altText mimeType } } }
        whoWeAreAr { heading body highlights { text } image { node { sourceUrl mediaItemUrl altText mimeType } } }
        accountabilityAr { heading intro items { title description } }
        scaleAr { heading description items { value label } }
        credentialsAr { heading description items { title issuer description logo { node { sourceUrl mediaItemUrl altText mimeType } } } }
        visionAr { heading statement pillars { title description } }
        capabilityAr { heading intro items { title description } }
        leadershipAr { hideSection heading intro members { name role group bio photo { node { sourceUrl mediaItemUrl altText mimeType mediaDetails { width height } portrait { photoIsCutout } } } } }
        closingCtaAr { heading description primaryLabel primaryUrl secondaryLabel secondaryUrl }
      }
    }
  }
`;

/* ------------------------------- Careers page ------------------------------ */

/**
 * `careersSettings.careersPage` (EN) and `careersSettings.careersPageAr` (AR; every
 * group suffixed `Ar`), live 2026-11-18. Verified against introspection; no field
 * here is assumed. The Arabic groups are never merged with the English. The
 * vacancies table keeps its own query (`CAREERS`).
 */
export const CAREERS_PAGE = /* GraphQL */ `
  query CareersPage {
    careersSettings {
      careersPage {
        hero { eyebrow title description image { node { sourceUrl mediaItemUrl altText mimeType } } }
        capability { heading intro items { title description } }
        whyJoin { heading intro benefits { benefitTitle benefitDescription icon { node { sourceUrl mediaItemUrl altText mimeType } } } }
        traits { heading intro items { title description } }
        closingCta { heading description primaryLabel primaryUrl secondaryLabel secondaryUrl }
      }
      careersPageAr {
        heroAr { eyebrow title description image { node { sourceUrl mediaItemUrl altText mimeType } } }
        capabilityAr { heading intro items { title description } }
        whyJoinAr { heading intro benefits { benefitTitle benefitDescription icon { node { sourceUrl mediaItemUrl altText mimeType } } } }
        traitsAr { heading intro items { title description } }
        closingCtaAr { heading description primaryLabel primaryUrl secondaryLabel secondaryUrl }
      }
    }
  }
`;

/* --------------------- Company profile (About downloads) ------------------ */

/**
 * `aboutSettings.companyProfile` (options page). Both EN and AR profile files
 * come back as media nodes with `mediaItemUrl` + `fileSize` + `mimeType`; the
 * section heading/intro and per-file labels can be null (fall back to locale).
 */
export const COMPANY_PROFILE = /* GraphQL */ `
  query CompanyProfile {
    aboutSettings {
      companyProfile {
        sectionHeading
        sectionIntro
        profileEnLabel
        profileEnFile {
          node {
            mediaItemUrl
            fileSize
            mimeType
          }
        }
        profileArLabel
        profileArFile {
          node {
            mediaItemUrl
            fileSize
            mimeType
          }
        }
      }
      companyProfileAr {
        sectionHeadingAr
        sectionIntroAr
      }
    }
  }
`;

/**
 * Site-wide settings (options page). Only the fields the frontend renders are
 * selected. The query is locale-neutral (one shared cache entry); both language
 * groups are fetched and `normalizeSiteSettings` picks the active one.
 * `platform` is a multi-select in ACF, so it comes back as a list.
 */
export const SITE_SETTINGS = /* GraphQL */ `
  query SiteSettings {
    siteSettings {
      siteGlobal {
        contactEmail
        contactPhone
        footerTagline
        socialHeading
        legalName
        socialLinks {
          platform
          url
        }
      }
      siteGlobalAr {
        footerTaglineAr
        socialHeadingAr
        legalNameAr
      }
    }
  }
`;

/**
 * Default social (Open Graph / Twitter) image: the site-wide fallback set in the
 * CMS SEO settings. Verified against the production schema: `seo.openGraph`
 * (SEOOpenGraph) exposes `defaultImage` (MediaItem), whose `sourceUrl` is the
 * public file URL.
 */
export const DEFAULT_SOCIAL_IMAGE = /* GraphQL */ `
  query DefaultSocialImage {
    seo {
      openGraph {
        defaultImage {
          sourceUrl
        }
      }
    }
  }
`;
