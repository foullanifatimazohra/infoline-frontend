/**
 * Frontend-facing types for the WPGraphQL content models.
 *
 * Shapes here are the *normalized* contract: ACF nullability (handover §3) is
 * resolved in `normalize.ts` — repeaters/relationships become arrays, missing
 * optionals become `null`. UI code never sees raw WPGraphQL shapes.
 *
 * Field/type names are frozen per handover §8; changes must be announced.
 */

export type ImageField = { src: string; alt: string };

export type Cta = {
  label: string | null;
  url: string | null;
};

export type CtaBand = Cta & { description: string | null };

/** A full CTA panel: heading + description + button (serviceProof.cta, caseStudy.cta). */
export type CtaPanel = {
  heading: string | null;
  description: string | null;
  label: string | null;
  url: string | null;
};

export type Term = { name: string; slug: string };

/** Minimal link pair for relationship fields (`relatedServices`, etc.). */
export type Ref = { title: string; uri: string };

/* ------------------------------------------------------------------ */
/* Service — serviceCoreContent + serviceProof                         */
/* ------------------------------------------------------------------ */

export type ServiceApproachStep = { title: string; description: string };
export type ServiceFaq = { question: string; answer: string };

/**
 * serviceProof.results — { result, metricName, clientDescription }.
 * Deliberately NOT the same type as CaseStudyResult (handover §3).
 */
export type ServiceResult = {
  result: string;
  metricName: string;
  clientDescription: string;
};

export type Service = {
  title: string;
  uri: string;
  problemStatement: string | null;
  image: ImageField | null;
  expertCta: Cta;
  faqCta: Cta;
  approachSteps: ServiceApproachStep[];
  capabilities: string[];
  proof: {
    results: ServiceResult[];
    relatedCaseStudies: Ref[];
    faqs: ServiceFaq[];
    cta: CtaPanel;
  };
  pillars: Term[];
  sectors: Term[];
};

export type ServiceListItem = {
  title: string;
  uri: string;
  pillars: Term[];
  problemStatement: string | null;
};

/* ------------------------------------------------------------------ */
/* Case study — caseStudyCoreContent                                   */
/* ------------------------------------------------------------------ */

export type CaseStudyHeroMetric = { metric: string; measure: string };

/**
 * caseStudyCoreContent.results — { measure, before, after }.
 * Deliberately NOT the same type as ServiceResult (handover §3).
 */
export type CaseStudyResult = { measure: string; before: string; after: string; unit: string };

/** `approachRows` repeater: a labelled step of the approach. */
export type CaseStudyApproachRow = { label: string; text: string };

export type CaseStudy = {
  title: string;
  uri: string;
  /** WordPress `menuOrder` (the CMS ordering); null when the CMS sends none. */
  menuOrder: number | null;
  industrySectors: Term[];
  featuredResult: string | null;
  resultMetric: string | null;
  clientName: string | null;
  engagementLength: string | null;
  scale: string | null;
  heroMetrics: CaseStudyHeroMetric[];
  image: ImageField | null;
  challenge: string | null;
  approach: string | null;
  /** Structured approach (repeater); empty when the CMS only has the `approach` text. */
  approachRows: CaseStudyApproachRow[];
  results: CaseStudyResult[];
  quote: {
    text: string | null;
    name: string | null;
    title: string | null;
    organisation: string | null;
  };
  cta: CtaPanel;
  relatedServices: Ref[];
};

/* ------------------------------------------------------------------ */
/* Solution / pillar — solutionContent                                 */
/* ------------------------------------------------------------------ */

export type Solution = {
  title: string;
  uri: string;
  icon: ImageField | null;
  /** Post featured image (ACF group has no image field). */
  image: ImageField | null;
  pillarLabel: string | null;
  /** `serviceFamily`: the rail's secondary line (e.g. "CX & BPO"). */
  family: string | null;
  /** `serviceHeadline`: the bold line under the service title. */
  headline: string | null;
  /** `serviceSummary`: the summary line under the headline. */
  summary: string | null;
  /** WordPress `menu_order`; the list is already served in this order. `null` when unset. */
  menuOrder: number | null;
  problemStatement: string | null;
  /** Plain text repeater, NOT a relationship — entries have no page links yet. */
  services: string[];
  cta: Cta;
};

/* ------------------------------------------------------------------ */
/* Industry — industryCoreContent                                      */
/* ------------------------------------------------------------------ */

export type Industry = {
  title: string;
  uri: string;
  intro: string | null;
  image: ImageField | null;
  cta: Cta;
  procurementItems: { title: string; description: string }[];
  sectorServices: {
    services: Ref[];
    description: string | null;
  }[];
  faqs: ServiceFaq[];
  ctaBand: {
    heading: string | null;
    description: string | null;
  };
  proof: { metric: string | null; point: string | null };
};

/**
 * One row of the industries listing: the fields the Industries page needs.
 * `featuredImage` is the card photo (378x458 in the live CMS); `image` is the
 * ACF `heroImage` (a small placeholder today).
 */
export type IndustryListItem = {
  databaseId: number;
  /** WordPress `menu_order`; the list is already served in this order. `null` when unset. */
  menuOrder: number | null;
  /** `industryHeadline`: the bold line under the sector title. */
  headline: string | null;
  /** `sectorIcon`: the sector's icon (colour mask: transparent monochrome PNG/SVG). */
  icon: ImageField | null;
  title: string;
  uri: string;
  intro: string | null;
  image: ImageField | null;
  featuredImage: ImageField | null;
  cta: Cta;
  procurementTitles: string[];
};

/* ------------------------------------------------------------------ */
/* Client — clientContent                                              */
/* ------------------------------------------------------------------ */

export type Client = {
  id: string;
  databaseId: number;
  slug: string;
  name: string;
  logo: ImageField | null;
  /** WordPress `menu_order` (CMS ordering). `null` when the CMS sends none. */
  menuOrder: number | null;
  /**
   * `clientDetails.clientType`, lowercased and trimmed (`client`, `partner`).
   * Empty when the Content Team has not classified the record.
   */
  clientTypes: string[];
  /** `clientDetails.row`, trimmed. Only meaningful for partners (rows `1` and `2`). */
  rows: string[];
  /**
   * Polylang translations of this record (`Client.translations`), each with its own
   * featured image. This is the only verified link between an Arabic client and
   * its English original; names are never compared.
   */
  translations: { databaseId: number; language: string; logo: ImageField | null }[];
};

/* ------------------------------------------------------------------ */
/* Hubs / options pages                                                */
/* ------------------------------------------------------------------ */

/** A hub button: raw CMS values; the consumer validates the destination. */
export type HubButton = { label: string | null; url: string | null };

export type HubFaq = {
  heading: string | null;
  items: { question: string; answer: string }[];
};

export type Hubs = {
  caseStudies: {
    /** Hero h1 lead run (`hubHeading` / `hubHeadingAr`). */
    heading: string;
    /** Hero h1 accent run (`hubHeadingAccent` / `hubHeadingAccentAr`). */
    headingAccent: string | null;
    intro: string;
    ctaHeading: string | null;
  } & CtaBand;
  industries: {
    /** Sectors section title (`hubHeading`). */
    heading: string;
    intro: string;
    ctaHeading: string | null;
    /** Hero h1 as two typographic segments (`hubHeadingLead` / `hubHeadingAccent`). */
    headingLead: string | null;
    headingAccent: string | null;
    /** "How does CX differ by industry?" block. */
    differ: {
      heading: string | null;
      description: string | null;
      items: { title: string; description: string }[];
    };
    faq: HubFaq;
  } & CtaBand;
  solutions: {
    heading: string;
    intro: string;
    hero: {
      titleLead: string | null;
      titleAccent: string | null;
      description: string | null;
      primary: HubButton;
      secondary: HubButton;
    };
    partnerCta: {
      heading: string | null;
      description: string | null;
      primary: HubButton;
      secondary: HubButton;
    };
    faq: HubFaq;
  };
};

/* ------------------------------------------------------------------ */
/* Careers — careersCoreContent                                        */
/* ------------------------------------------------------------------ */

export type Career = {
  databaseId: number;
  title: string;
  uri: string;
  slug: string;
  location: string | null;
  discipline: string | null;
  jobType: string | null;
  /** `portalLabel`: text of the external recruitment portal button. */
  portalLabel: string | null;
  /** `portalUrl`: external recruitment portal; http(s) only, otherwise null. */
  portalUrl: string | null;
};

/* ------------------------------------------------------------------ */
/* Blog / insights — WP posts                                         */
/* ------------------------------------------------------------------ */

export type PostListItem = {
  databaseId: number;
  title: string;
  slug: string;
  uri: string;
  /** ISO date string from WP. */
  date: string;
  /** Raw HTML excerpt (WP wraps it in <p>…</p>). */
  excerpt: string | null;
  image: ImageField | null;
  categories: Term[];
};

/**
 * The few post fields a teaser card renders (title, link, first category,
 * image). What the Insights route caches and sends to the browser, instead of
 * whole list items.
 */
export type PostCard = Pick<PostListItem, "title" | "slug" | "image" | "categories" | "date"> & {
  /** Plain-text excerpt (HTML stripped, length-capped) or null. */
  excerpt: string | null;
};

export type Post = PostListItem & {
  /** Raw HTML post body. */
  content: string | null;
};

/* ------------------------------------------------------------------ */
/* Insights — `insight` custom post type (Newsroom)                    */
/* ------------------------------------------------------------------ */

/** One page of a cursor-paginated connection (`pageInfo.endCursor` / `hasNextPage`). */
export type CursorPage<T> = {
  items: T[];
  /** True only when a next page exists AND `endCursor` can be used to fetch it. */
  hasNextPage: boolean;
  endCursor: string | null;
};

/** A translation of an Insight in another language (Polylang `translations`). */
export type InsightTranslation = {
  locale: "en" | "ar";
  /** Authoritative CMS URI of the counterpart record, language segment included. */
  uri: string;
};

/**
 * `eventDetails` (ACF). Populated by the CMS only on items typed `event`; every
 * field is independently optional. Dates are the CMS strings, not parsed.
 */
export type InsightEventDetails = {
  start: string | null;
  end: string | null;
  location: string | null;
  /** http(s) or root-relative only; anything else is dropped. */
  url: string | null;
};

export type InsightListItem = {
  databaseId: number;
  title: string;
  slug: string;
  /** Authoritative CMS URI (already carries the `/ar` segment for Arabic). */
  uri: string;
  /** CMS date string (site-local, no offset) or null. */
  date: string | null;
  /** Raw HTML excerpt (WP wraps it in <p>…</p>). */
  excerpt: string | null;
  image: ImageField | null;
  /** Language of this record; always equals the locale it was requested for. */
  locale: "en" | "ar";
  translations: InsightTranslation[];
  /** `insightTypes` (article | event | news today). Not assumed to be exactly one. */
  types: Term[];
  topics: Term[];
  /** `insightContent.isFeatured` as stored. No uniqueness or ordering is implied. */
  isFeatured: boolean;
  /** Null for items without event data (articles, news, events with no fields set). */
  eventDetails: InsightEventDetails | null;
};

export type InsightSeo = {
  title: string | null;
  description: string | null;
  openGraphTitle: string | null;
  openGraphDescription: string | null;
};

export type Insight = InsightListItem & {
  /** Raw HTML body. */
  content: string | null;
  seo: InsightSeo;
};

/** `insightType` / `insightTopic` term. */
export type InsightTerm = Term;

/**
 * Term with the CMS `count`. Terms are language-neutral today, so the count
 * spans every language: it is NOT the number of items in the requested locale.
 */
export type InsightTermSummary = Term & { allLanguagesCount: number | null };

/** Result of listing the Insights attached to one term (term-side query). */
export type InsightTermListing = {
  term: InsightTermSummary;
  page: CursorPage<InsightListItem>;
};

export type InsightTaxonomy = "type" | "topic";

/* ------------------------------------------------------------------ */
/* Company profile — aboutSettings.companyProfile (About downloads)    */
/* ------------------------------------------------------------------ */

export type CompanyProfileFile = {
  url: string;
  /** Size in bytes (WP returns a number or a formatted string). */
  fileSize: number | null;
  mimeType: string | null;
};

export type CompanyProfile = {
  heading: string | null;
  intro: string | null;
  /** Arabic heading / intro (`companyProfileAr`); never filled from English. */
  headingAr: string | null;
  introAr: string | null;
  en: { label: string | null; file: CompanyProfileFile | null };
  ar: { label: string | null; file: CompanyProfileFile | null };
};

/* ------------------------------------------------------------------ */
/* Site settings (contact details + social profiles)                   */
/* ------------------------------------------------------------------ */

export const SOCIAL_PLATFORMS = ["linkedin", "x", "instagram", "facebook", "youtube"] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export type SiteSettings = {
  /** Validated address, or null when the CMS has none usable. */
  contactEmail: string | null;
  /** Display text as entered in the CMS, or null. */
  contactPhone: string | null;
  /** Footer tagline in the active language; null when the CMS has none (never borrowed from the other language). */
  footerTagline: string | null;
  /** Heading above the social links, active language. */
  socialHeading: string | null;
  /** Legal entity name for the copyright line, active language. */
  legalName: string | null;
  /** Only supported platforms with a valid http(s) URL, one per platform. */
  socialLinks: { platform: SocialPlatform; url: string }[];
};
