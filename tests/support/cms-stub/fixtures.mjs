// Deterministic WPGraphQL fixtures for the local CMS stub.
//
// Every shape here mirrors the selection sets in lib/wp/queries.ts and the
// inline queries in lib/wp/api.ts; nothing is copied from the live CMS and no
// field exists that those queries do not request (tests/unit/wp/stub-fixtures
// enforces this against the query text actually sent). Content is invented
// and clearly synthetic. English and Arabic variants share structure.
//
// Data variants (see `resolve`):
//   full      every field populated
//   empty     CMS has no content: lists are empty, by-URI/slug lookups miss,
//             options pages carry no groups
//   null-acf  entities exist but every ACF group is null
//   partial   ACF groups exist but every leaf is null and repeaters are null
//
// Plus one cross-cutting scenario, `NO_ARABIC_INSIGHTS`: everything is `full`
// except that no Arabic Insight exists (the live CMS today). Arabic listings are
// empty and an `/ar/…` lookup is answered with the English record, exactly as
// Polylang does.

const MEDIA = "http://127.0.0.1:3199/stub-media";

/** The CMS text is data; the stub only needs two languages. */
const T = {
  en: {
    service: "Contact Centre Outsourcing",
    serviceProblem: "Peaks overwhelm your in-house team.",
    caseStudy: "Stabilising a 200-seat operation",
    solution: "Customer Experience",
    industry: "Government",
    client: "Example Ministry",
    career: "Quality Analyst",
    post: "How to staff a seasonal peak",
    cta: "Talk to an expert",
    hub: "Case studies",
    hubAccent: "that moved the numbers",
    rowPeople: "People",
    rowPeopleText: "Coached every team lead.",
    rowProcessText: "Rebuilt the routing rules.",
    unit: "Points",
    // Additional case studies (list fixtures only; by-URI keeps the first).
    more: [
      {
        title: "Lifting first-contact resolution",
        slug: "lifting-first-contact-resolution",
        client: "Example Utility",
        metric: "First-contact resolution",
        approach: "Re-trained the floor.\nRebuilt the knowledge base.",
        results: ["Resolved first time", "Fewer repeat calls", "Faster onboarding", "Higher quality score"],
      },
      {
        title: "One queue for every channel",
        slug: "one-queue-for-every-channel",
        client: "Example Authority",
        metric: "Channels unified",
        approach: "Connected six channels into one queue.",
        results: ["Channels in one queue", "Interactions analysed"],
      },
    ],
  },
  ar: {
    service: "الاستعانة بمصادر خارجية لمراكز الاتصال",
    serviceProblem: "فترات الذروة تُرهق فريقك الداخلي.",
    caseStudy: "تثبيت تشغيل مركز من ٢٠٠ مقعد",
    solution: "تجربة العملاء",
    industry: "القطاع الحكومي",
    client: "وزارة نموذجية",
    career: "محلل جودة",
    post: "كيف تُجهّز فريقك لموسم الذروة",
    cta: "تحدث إلى خبير",
    hub: "دراسات الحالة",
    hubAccent: "غيّرت الأرقام",
    rowPeople: "الأفراد",
    rowPeopleText: "دربنا كل قائد فريق.",
    rowProcessText: "أعدنا بناء قواعد التوجيه.",
    unit: "نقاط",
    more: [
      {
        title: "رفع الحل من أول اتصال",
        slug: "lifting-first-contact-resolution",
        client: "مرفق نموذجي",
        metric: "الحل من أول اتصال",
        approach: "إعادة تدريب الفريق.\nإعادة بناء قاعدة المعرفة.",
        results: ["حلول من المرة الأولى", "اتصالات متكررة أقل", "تأهيل أسرع", "درجة جودة أعلى"],
      },
      {
        title: "طابور واحد لكل القنوات",
        slug: "one-queue-for-every-channel",
        client: "هيئة نموذجية",
        metric: "قنوات موحّدة",
        approach: "ربط ست قنوات في طابور واحد.",
        results: ["قنوات في طابور واحد", "تفاعلات محلّلة"],
      },
    ],
  },
};

const prefix = (locale) => (locale === "ar" ? "/ar" : "");
const img = (name, alt) => ({ node: { sourceUrl: `${MEDIA}/${name}.jpg`, altText: alt } });
const terms = (...pairs) => ({ nodes: pairs.map(([name, slug]) => ({ name, slug })) });

/** Stable URIs per locale. By-URI lookups accept exactly these. */
export const uris = (locale) => ({
  service: `${prefix(locale)}/services/contact-centre-outsourcing/`,
  caseStudy: `${prefix(locale)}/case-studies/stabilising-a-200-seat-operation/`,
  solution: `${prefix(locale)}/solutions/customer-experience/`,
  industry: `${prefix(locale)}/industries/government/`,
  career: `${prefix(locale)}/careers/quality-analyst/`,
  postSlug: locale === "ar" ? "seasonal-peak-ar" : "seasonal-peak",
  insight: `${prefix(locale)}/insights/lead-article/`,
});

/* --------------------------------- Service -------------------------------- */

function service(locale, variant) {
  const t = T[locale];
  const u = uris(locale);
  const base = { title: t.service, uri: u.service };
  if (variant === "null-acf") {
    return { ...base, serviceCoreContent: null, serviceProof: null, pillars: null, sectors: null };
  }
  if (variant === "partial") {
    return {
      ...base,
      serviceCoreContent: {
        problemStatement: null,
        serviceImage: null,
        expertCtaLabel: null,
        expertCtaUrl: null,
        faqCtaLabel: null,
        faqCtaUrl: null,
        approachSteps: null,
        capabilities: null,
      },
      serviceProof: {
        results: null,
        relatedCaseStudy: null,
        faqs: null,
        ctaHeading: null,
        ctaDescription: null,
        ctaLabel: null,
        ctaUrl: null,
      },
      pillars: { nodes: [] },
      sectors: { nodes: [] },
    };
  }
  return {
    ...base,
    serviceCoreContent: {
      problemStatement: t.serviceProblem,
      serviceImage: img("service", t.service),
      expertCtaLabel: t.cta,
      expertCtaUrl: "/contact",
      faqCtaLabel: "FAQ",
      faqCtaUrl: "/contact#faq",
      approachSteps: [
        { title: "Assess", description: "Baseline the operation." },
        { title: "Stabilise", description: "Fix the biggest leaks first." },
      ],
      capabilities: [{ capability: "Voice" }, { capability: "Chat" }, { capability: null }],
    },
    serviceProof: {
      results: [{ result: "-32%", metricName: "Handle time", clientDescription: "Regional telecom" }],
      relatedCaseStudy: { nodes: [{ title: t.caseStudy, uri: u.caseStudy }] },
      faqs: [{ question: "How fast can we start?", answer: "Within four weeks." }],
      ctaHeading: t.cta,
      ctaDescription: "Tell us about your operation.",
      ctaLabel: t.cta,
      ctaUrl: "/contact",
    },
    pillars: terms([t.solution, "customer-experience"]),
    sectors: terms([t.industry, "government"]),
  };
}

const serviceListItem = (locale, variant) => {
  const s = service(locale, variant);
  return {
    title: s.title,
    uri: s.uri,
    pillars: variant === "null-acf" ? null : variant === "partial" ? { nodes: [] } : s.pillars,
    serviceCoreContent:
      variant === "null-acf"
        ? null
        : { problemStatement: s.serviceCoreContent.problemStatement },
  };
};

/* ------------------------------- Case study ------------------------------- */

function caseStudy(locale, variant, n = 0) {
  const t = T[locale];
  const u = uris(locale);
  const extra = n > 0 ? t.more[n - 1] : null;
  const base = {
    title: extra ? extra.title : t.caseStudy,
    uri: extra ? `${prefix(locale)}/case-studies/${extra.slug}/` : u.caseStudy,
  };
  if (variant === "null-acf") {
    return { ...base, menuOrder: null, industrySectors: null, caseStudyCoreContent: null };
  }
  if (variant === "partial") {
    return {
      ...base,
      menuOrder: null,
      industrySectors: { nodes: [] },
      caseStudyCoreContent: {
        featuredResult: null,
        resultMetric: null,
        clientName: null,
        engagementLength: null,
        scale: null,
        heroMetrics: null,
        heroImage: null,
        challenge: null,
        approach: null,
        approachRows: null,
        results: null,
        clientQuote: null,
        quoteName: null,
        quoteTitle: null,
        quoteOrganisation: null,
        ctaHeading: null,
        ctaDescription: null,
        ctaLabel: null,
        ctaUrl: null,
        relatedServices: null,
      },
    };
  }
  return {
    ...base,
    // CMS order: the list below is returned reversed on purpose; `menuOrder` decides.
    menuOrder: n + 1,
    industrySectors: terms([t.industry, "government"]),
    caseStudyCoreContent: {
      // The last extra record carries unfilled template placeholders, as the live CMS does today.
      featuredResult: n === 2 ? "[RESULT: 00%]" : n === 1 ? "+26%" : "-32%",
      resultMetric: extra ? extra.metric : "AHT",
      clientName: extra ? extra.client : t.client,
      engagementLength: "18 months",
      scale: n === 2 ? null : "200 seats",
      heroMetrics: [{ metric: "-32%", measure: "Handle time" }],
      heroImage: n === 0 ? img("case-study", t.caseStudy) : null,
      challenge: "Peaks overwhelmed the team.",
      approach: extra ? extra.approach : "Re-baselined staffing and routing.",
      // Structured approach: only the first record carries rows; the others keep the plain text.
      approachRows: n === 0 ? [{ label: t.rowPeople, text: t.rowPeopleText }, { label: null, text: t.rowProcessText }, { label: "[LABEL]", text: "" }] : null,
      results: extra
        ? extra.results.map((measure, i) => ({ measure, before: i === 0 ? "40%" : null, after: `${(i + 1) * 12}%`, unit: i === 0 ? t.unit : null }))
        : [{ measure: "AHT", before: "9m", after: "6m", unit: t.unit }],
      clientQuote: n === 0 ? "They gave us our evenings back." : n === 2 ? "[Client Quote]" : null,
      quoteName: n === 0 ? "A. Example" : null,
      quoteTitle: n === 0 ? "Director" : "[JOB TITLE]",
      quoteOrganisation: n === 0 ? t.client : "[ORGANISATION]",
      ctaHeading: t.cta,
      ctaDescription: "See how we can help.",
      ctaLabel: t.cta,
      ctaUrl: "/contact",
      relatedServices: { nodes: [{ title: t.service, uri: u.service }] },
    },
  };
}

/** The listing selects the same fields as the detail query. */
const caseStudyList = (locale, variant) =>
  variant === "full" ? [2, 1, 0].map((n) => caseStudy(locale, variant, n)) : [caseStudy(locale, variant)];

/* ---------------------------- Solution / pillar --------------------------- */

/** Synthetic Backend-contract (2026-11-15) service copy: family, headline and summary. */
const SERVICE_COPY = {
  en: { family: "CX & BPO", headline: "Run the whole operation, end to end.", summary: "End-to-end operations." },
  ar: { family: "تجربة العملاء والتعهيد", headline: "أنت تملك العميل. ونحن ندير العملية.", summary: "عمليات متكاملة من البداية للنهاية." },
};

function solutionContent(locale, variant) {
  const t = T[locale];
  if (variant === "null-acf") return null;
  if (variant === "partial") {
    return {
      icon: null,
      pillarLabel: null,
      serviceFamily: null,
      serviceHeadline: null,
      serviceSummary: null,
      problemStatement: null,
      services: null,
      ctaLabel: null,
      ctaUrl: null,
    };
  }
  return {
    icon: img("solution-icon", t.solution),
    pillarLabel: "Pillar 1",
    serviceFamily: SERVICE_COPY[locale].family,
    serviceHeadline: SERVICE_COPY[locale].headline,
    serviceSummary: SERVICE_COPY[locale].summary,
    problemStatement: t.serviceProblem,
    services: [{ service: t.service }, { service: null }],
    ctaLabel: t.cta,
    ctaUrl: "/contact",
  };
}

const solutionByUri = (locale, variant) => ({
  title: T[locale].solution,
  uri: uris(locale).solution,
  menuOrder: variant === "partial" || variant === "null-acf" ? null : 10,
  solutionContent: solutionContent(locale, variant),
});

// The Solutions list query also asks for `featuredImage`; SOLUTION_BY_URI does not.
/** Further synthetic services for the Solutions listing (n >= 1; n = 0 is the by-URI one). */
export const MANY_SOLUTIONS = "many-solutions";

const EXTRA_SOLUTIONS = {
  en: ["Technology Services", "Workforce Management", "Business Intelligence", "Training", "Quality", "CX Transformation", "HR Outsourcing"],
  ar: ["خدمات التكنولوجيا", "إدارة القوى العاملة", "ذكاء الأعمال", "التدريب", "الجودة", "تحول تجربة العملاء", "الموارد البشرية"],
};

const solutionListItem = (locale, variant, n = 0) => {
  const extra = EXTRA_SOLUTIONS[locale];
  const named = n === 0 ? null : n <= extra.length ? extra[n - 1] : `${extra[0]} ${n + 1}`;
  const content = solutionContent(locale, variant);
  return {
    title: named ?? T[locale].solution,
    uri: n === 0 ? uris(locale).solution : `${prefix(locale)}/solutions/service-${n + 1}/`,
    menuOrder: variant === "partial" || variant === "null-acf" ? null : (n + 1) * 10,
    featuredImage: variant === "full" ? img("solution", named ?? T[locale].solution) : null,
    solutionContent:
      content && n > 0
        ? {
            ...content,
            // Two paragraphs (blank-line separated) and a CMS-host CTA that must not render.
            problemStatement: `${T[locale].serviceProblem}

${T[locale].serviceProblem}`,
            ctaUrl: n === 2 ? "http://127.0.0.1:3199/solutions/x/" : content.ctaUrl,
          }
        : content,
  };
};
/**
 * Scenario name: Solutions and Industries are stored in the REVERSE of their `menu_order`
 * (as when the Content Team reorders records). The stub applies `orderby: MENU_ORDER` like
 * WPGraphQL, so a page that dropped the ordering argument would show the reversed order.
 */
export const SHUFFLED_ORDER = "shuffled-order";

const solutionList = (locale, variant) =>
  variant === SHUFFLED_ORDER
    ? [0, 1, 2, 3, 4, 5, 6, 7].map((n) => solutionListItem(locale, "full", n)).reverse()
    : variant === MANY_SOLUTIONS
    ? Array.from({ length: 10 }, (_, n) => solutionListItem(locale, "full", n))
    : variant === "full"
      ? [0, 1, 2, 3, 4, 5, 6, 7].map((n) => solutionListItem(locale, variant, n))
      : [solutionListItem(locale, variant)];

/* -------------------------------- Industry -------------------------------- */

function industry(locale, variant) {
  const t = T[locale];
  const u = uris(locale);
  const base = { title: t.industry, uri: u.industry };
  if (variant === "null-acf") return { ...base, industryCoreContent: null };
  if (variant === "partial") {
    return {
      ...base,
      industryCoreContent: {
        industryIntro: null,
        heroImage: null,
        ctaLabel: null,
        ctaUrl: null,
        procurementItems: null,
        sectorServices: null,
        securityFaqs: null,
        ctaHeading: null,
        ctaDescription: null,
        proofMetric: null,
        proofPoint: null,
      },
    };
  }
  return {
    ...base,
    industryCoreContent: {
      industryIntro: "Citizen services that scale.",
      heroImage: img("industry", t.industry),
      ctaLabel: t.cta,
      ctaUrl: "/contact",
      procurementItems: [{ itemTitle: "Tendering", itemDescription: "Framework-friendly." }],
      sectorServices: [
        {
          service: { nodes: [{ title: t.service, uri: u.service }] },
          serviceDescription: "Voice and chat for citizens.",
        },
      ],
      securityFaqs: [{ question: "Where is data hosted?", answer: "In-country." }],
      ctaHeading: t.cta,
      ctaDescription: "Plan a pilot.",
      proofMetric: "98%",
      proofPoint: "Citizen satisfaction",
    },
  };
}

/** Synthetic sectors for the Industries listing (the first is the by-URI one). */
const SECTORS = {
  en: [
    ["Government", "government", "Citizen services that scale."],
    ["Telecom", "telecom", "High-volume care and retention."],
    ["Banking", "banking", "Regulated, auditable service."],
    ["Utilities", "utilities", "Billing and outage peaks."],
    ["Logistics", "logistics", "Time-sensitive journeys."],
    ["Retail", "retail", "Orders, returns and campaigns."],
  ],
  ar: [
    ["القطاع الحكومي", "government", "خدمات المواطنين على نطاق واسع."],
    ["الاتصالات", "telecom", "رعاية وحفاظ بكميات كبيرة."],
    ["المصارف", "banking", "خدمة منظمة وقابلة للتدقيق."],
    ["المرافق", "utilities", "ذروة الفوترة والانقطاعات."],
    ["النقل", "logistics", "رحلات حساسة للوقت."],
    ["التجزئة", "retail", "الطلبات والمرتجعات والحملات."],
  ],
};
const HEADLINE = { en: "Service built for this sector", ar: "خدمة مصممة لهذا القطاع" };
const TAGS = { en: ["Secure data", "24/7 cover", "Clear escalation"], ar: ["بيانات آمنة", "تغطية دائمة", "تصعيد واضح"] };

/** Scenario name: nine published industries in each language (dynamic record counts). */
export const MANY_INDUSTRIES = "many-industries";

const industryListItem = (locale, variant, n = 0) => {
  const [title, slug, intro] = SECTORS[locale][n % SECTORS[locale].length];
  const suffix = n >= SECTORS[locale].length ? `-${n + 1}` : "";
  const base = {
    databaseId: (locale === "ar" ? 200 : 100) + n,
    menuOrder: variant === "partial" || variant === "null-acf" ? null : (n + 1) * 10,
    title: suffix ? `${title} ${n + 1}` : title,
    uri: `${prefix(locale)}/industry/${slug}${suffix}/`,
  };
  if (variant === "null-acf") return { ...base, featuredImage: null, industryCoreContent: null };
  if (variant === "partial") {
    return {
      ...base,
      featuredImage: null,
      industryCoreContent: {
        industryHeadline: null,
        sectorIcon: null,
        industryIntro: null,
        heroImage: null,
        ctaLabel: null,
        ctaUrl: null,
        procurementItems: null,
      },
    };
  }
  return {
    ...base,
    featuredImage: img("industry", title),
    industryCoreContent: {
      industryHeadline: `${HEADLINE[locale]} (${title})`,
      sectorIcon: img("sector-icon", title),
      industryIntro: intro,
      heroImage: img("industry", title),
      ctaLabel: T[locale].cta,
      ctaUrl: "/contact",
      procurementItems: TAGS[locale].map((itemTitle) => ({ itemTitle })),
    },
  };
};
const industryList = (locale, variant) =>
  variant === SHUFFLED_ORDER
    ? SECTORS[locale].map((_, n) => industryListItem(locale, "full", n)).reverse()
    : variant === MANY_INDUSTRIES
    ? Array.from({ length: 9 }, (_, n) => industryListItem(locale, "full", n))
    : variant === "full"
      ? SECTORS[locale].map((_, n) => industryListItem(locale, variant, n))
      : [industryListItem(locale, variant)];

/* --------------------------------- Clients -------------------------------- */

const client = (locale, variant) => ({
  id: locale === "ar" ? "Y2xpZW50OjIw" : "Y2xpZW50OjEw",
  databaseId: locale === "ar" ? 20 : 10,
  slug: locale === "ar" ? "example-ministry-ar" : "example-ministry",
  title: T[locale].client,
  menuOrder: 0,
  clientDetails: { clientType: ["client"], row: null },
  featuredImage: variant === "full" ? img("client", T[locale].client) : null,
  translations: [],
});

/**
 * Partners are Client records with `clientDetails.clientType = ["partner"]` and
 * `row` "1" | "2" (the contract the Backend delivered). The live CMS has none
 * yet, so these are contract-valid fixtures: 8 in row one and 9 in row two, the
 * counts of the approved Figma frame. They ride along in the default `Clients`
 * operation, exactly like the live CMS where both live on one post type.
 */
export const PARTNER_NAMES = [
  ["Partner A1", "1"], ["Partner A2", "1"], ["Partner A3", "1"], ["Partner A4", "1"],
  ["Partner A5", "1"], ["Partner A6", "1"], ["Partner A7", "1"], ["Partner A8", "1"],
  ["Partner B1", "2"], ["Partner B2", "2"], ["Partner B3", "2"], ["Partner B4", "2"],
  ["Partner B5", "2"], ["Partner B6", "2"], ["Partner B7", "2"], ["Partner B8", "2"],
  ["Partner B9", "2"],
];
const partners = (locale, variant) =>
  PARTNER_NAMES.map(([name, row], i) => {
    const title = locale === "ar" ? `شريك ${i + 1}` : name;
    return {
      id: `partner-${locale}-${i}`,
      databaseId: (locale === "ar" ? 5000 : 4000) + i,
      slug: `partner-${locale}-${i}`,
      title,
      // Listed in reverse so the tests prove `menuOrder` (not list order) decides.
      menuOrder: PARTNER_NAMES.length - i,
      clientDetails: { clientType: ["partner"], row: [row] },
      featuredImage: variant === "full" ? img(`partner-${i + 1}`, title) : null,
      translations: [],
    };
  });

/** Scenario name: Clients exist but none is classified as a partner (the live state today). */
export const NO_PARTNERS = "no-partners";

/* --------------------------------- Careers -------------------------------- */

const career = (locale, variant) => ({
  databaseId: locale === "ar" ? 40 : 30,
  title: T[locale].career,
  uri: uris(locale).career,
  slug: locale === "ar" ? "quality-analyst-ar" : "quality-analyst",
  careersCoreContent:
    variant === "null-acf"
      ? null
      : variant === "partial"
        ? { location: null, discipline: null, jobType: null, portalLabel: null, portalUrl: null }
        : // Trailing whitespace is a documented CMS quirk (normalizeCareer trims it).
          {
            location: "Muscat \n",
            discipline: " Operations",
            jobType: "Full-time ",
            portalLabel: " Apply ",
            // Example host only: the stub never talks to a real portal.
            portalUrl: "https://recruit.example.test/jobs ",
          },
});

/* ------------------------------ Blog / insights --------------------------- */

const post = (locale, variant, withContent) => {
  const t = T[locale];
  const slug = uris(locale).postSlug;
  const row = {
    databaseId: locale === "ar" ? 60 : 50,
    title: t.post,
    slug,
    uri: `/blog/${slug}/`,
    date: "2026-03-05T09:30:00",
    excerpt: `<p>${t.post}</p>\n`,
    ...(withContent ? { content: `<p>${t.post}</p>\n\n<p>Second paragraph.</p>` } : {}),
    featuredImage: variant === "full" ? img("post", t.post) : null,
    categories: terms([locale === "ar" ? "مقالات" : "Articles", "articles"]),
  };
  if (variant === "partial") {
    return {
      ...row,
      excerpt: null,
      ...(withContent ? { content: null } : {}),
      categories: { nodes: [] },
    };
  }
  if (variant === "null-acf") {
    return { ...row, excerpt: null, ...(withContent ? { content: null } : {}), categories: null };
  }
  return row;
};

/* ----------------------------- Options / hubs ----------------------------- */

/** Empty Solutions hub `hero` / `partnerCta` groups (every leaf null), for the `partial` variant. */
const EMPTY_SOLUTIONS_BLOCK = {
  hero: { titleLead: null, titleAccent: null, description: null, primaryLabel: null, primaryUrl: null, secondaryLabel: null, secondaryUrl: null },
  partnerCta: { heading: null, description: null, primaryLabel: null, primaryUrl: null, secondaryLabel: null, secondaryUrl: null },
};

/** Synthetic hub copy from the 2026-11-15 contract (Solutions hero, partner CTA, FAQ; Industries differ, FAQ). */
const HUB_COPY = {
  en: {
    solutionsHero: {
      titleLead: "Trusted operations. Ways to improve",
      titleAccent: "performance",
      description: "Choose the full operating model or the capability you need most.",
      primaryLabel: "Talk to Our Team",
      primaryUrl: "/contact",
      secondaryLabel: "See the catalogue",
      secondaryUrl: "#catalogue",
    },
    partnerCta: {
      heading: "Build trusted solutions with Infoline",
      description: "Explore a technology or strategic partnership with our team.",
      primaryLabel: "Explore a Partnership",
      primaryUrl: "/contact",
      secondaryLabel: "Partner with Infoline",
      secondaryUrl: "/about",
    },
    solutionsFaq: {
      heading: "Questions buyers usually ask",
      items: [
        { question: "Can Infoline run only part of our operation?", answer: "Yes. Each service can be delivered on its own." },
        { question: "How is performance measured?", answer: "Against metrics agreed before go-live." },
      ],
    },
    differ: {
      heading: "How does CX differ by industry?",
      description: "The disciplines stay the same, but the pressures change.",
      items: [
        { title: "Telecom", description: "High volume and retention." },
        { title: "Government", description: "Citizen trust and access." },
        { title: "Utilities", description: "Billing and outage spikes." },
      ],
    },
    industriesFaq: {
      heading: "Questions buyers usually ask",
      items: [
        { question: "Which sectors does Infoline work with?", answer: "Every sector listed on this page." },
        { question: "Is the operating model the same in every sector?", answer: "How the disciplines apply changes by sector." },
      ],
    },
  },
  ar: {
    solutionsHero: {
      titleLead: "عمليات موثوقة. طرق لتحسين",
      titleAccent: "الأداء",
      description: "اختر نموذج التشغيل الكامل أو القدرة التي تحتاجها أكثر.",
      primaryLabel: "تحدث إلى فريقنا",
      primaryUrl: "/contact",
      secondaryLabel: "شاهد الكتالوج",
      secondaryUrl: "#catalogue",
    },
    partnerCta: {
      heading: "ابنِ حلولًا موثوقة مع إنفولاين",
      description: "استكشف شراكة تقنية أو استراتيجية مع فريقنا.",
      primaryLabel: "استكشف شراكة",
      primaryUrl: "/contact",
      secondaryLabel: "شارك مع إنفولاين",
      secondaryUrl: "/about",
    },
    solutionsFaq: {
      heading: "أسئلة يطرحها المشترون عادةً",
      items: [
        { question: "هل يمكن لإنفولاين إدارة جزء من عملياتنا فقط؟", answer: "نعم. يمكن تقديم كل خدمة بشكل مستقل." },
        { question: "كيف يُقاس الأداء؟", answer: "وفق مؤشرات متفق عليها قبل التشغيل." },
      ],
    },
    differ: {
      heading: "كيف تختلف تجربة العميل حسب القطاع؟",
      description: "تبقى التخصصات كما هي بينما تتغير الضغوط.",
      items: [
        { title: "الاتصالات", description: "حجم مرتفع واحتفاظ بالعملاء." },
        { title: "الحكومة", description: "ثقة المواطن وسهولة الوصول." },
        { title: "المرافق", description: "ذروات الفوترة والانقطاع." },
      ],
    },
    industriesFaq: {
      heading: "أسئلة يطرحها المشترون عادةً",
      items: [
        { question: "ما القطاعات التي تعمل معها إنفولاين؟", answer: "كل قطاع مذكور في هذه الصفحة." },
        { question: "هل يتغير نموذج التشغيل حسب القطاع؟", answer: "يتغير تطبيق التخصصات حسب القطاع." },
      ],
    },
  },
};

function hubs(locale, variant) {
  const t = T[locale];
  if (variant === "empty" || variant === "null-acf") {
    return { caseStudiesSettings: null, industriesHubSettings: null, solutionsSettings: null };
  }
  if (variant === "partial") {
    return {
      caseStudiesSettings: {
        caseStudiesHub: {
          hubHeading: null,
          hubHeadingAccent: null,
          hubIntro: null,
          ctaHeading: null,
          ctaDescription: null,
          ctaLabel: null,
          ctaUrl: null,
        },
        caseStudiesHubAr: {
          hubHeadingAr: "   ",
          hubHeadingAccentAr: "",
          hubIntroAr: null,
          ctaHeadingAr: "",
          ctaDescriptionAr: null,
          ctaLabelAr: null,
          ctaUrlAr: null,
        },
      },
      industriesHubSettings: {
        industriesHub: {
          hubHeading: null,
          hubHeadingLead: null,
          hubHeadingAccent: null,
          hubIntro: null,
          ctaHeading: null,
          ctaDescription: null,
          ctaLabel: null,
          ctaUrl: null,
          differ: { heading: null, description: null, items: null },
          faq: { heading: null, items: null },
        },
        industriesHubAr: {
          hubHeadingAr: null,
          hubHeadingLeadAr: null,
          hubHeadingAccentAr: null,
          hubIntroAr: null,
          ctaHeadingAr: null,
          ctaDescriptionAr: null,
          ctaLabelAr: null,
          ctaUrlAr: null,
          differAr: { heading: null, description: null, items: null },
          faqAr: { heading: null, items: null },
        },
      },
      solutionsSettings: {
        solutionsHubSettings: {
          solutionsHeading: null,
          solutionsIntro: null,
          hero: EMPTY_SOLUTIONS_BLOCK.hero,
          partnerCta: EMPTY_SOLUTIONS_BLOCK.partnerCta,
          faq: { heading: null, items: null },
        },
        solutionsHubAr: {
          solutionsHeadingAr: null,
          solutionsIntroAr: null,
          heroAr: EMPTY_SOLUTIONS_BLOCK.hero,
          partnerCtaAr: EMPTY_SOLUTIONS_BLOCK.partnerCta,
          faqAr: { heading: null, items: null },
        },
      },
    };
  }
  const ar = T.ar;
  return {
    caseStudiesSettings: {
      caseStudiesHubAr: {
        hubHeadingAr: ar.hub,
        hubHeadingAccentAr: ar.hubAccent,
        hubIntroAr: "الإثبات لا الوعود.",
        ctaHeadingAr: ar.cta,
        ctaDescriptionAr: "ابدأ محادثة.",
        ctaLabelAr: ar.cta,
        ctaUrlAr: "/contact",
      },
      caseStudiesHub: {
        hubHeading: t.hub,
        hubHeadingAccent: t.hubAccent,
        hubIntro: "Proof, not promises.",
        ctaHeading: t.cta,
        ctaDescription: "Start a conversation.",
        ctaLabel: t.cta,
        ctaUrl: "/contact",
      },
    },
    industriesHubSettings: {
      industriesHubAr: {
        hubHeadingAr: ar.industry,
        hubHeadingLeadAr: "عمليات موثوقة، مصمّمة وفق",
        hubHeadingAccentAr: "قطاعك",
        hubIntroAr: "تنفيذ خاص بكل قطاع.",
        ctaHeadingAr: ar.cta,
        ctaDescriptionAr: "خطط لتجربة.",
        ctaLabelAr: ar.cta,
        ctaUrlAr: "/contact",
        differAr: HUB_COPY.ar.differ,
        faqAr: HUB_COPY.ar.industriesFaq,
      },
      industriesHub: {
        hubHeading: t.industry,
        hubHeadingLead: "Trusted operations, shaped for",
        hubHeadingAccent: "your sector",
        hubIntro: "Sector-specific delivery.",
        ctaHeading: t.cta,
        ctaDescription: "Plan a pilot.",
        ctaLabel: t.cta,
        ctaUrl: "/contact",
        differ: HUB_COPY.en.differ,
        faq: HUB_COPY.en.industriesFaq,
      },
    },
    solutionsSettings: {
      solutionsHubSettings: {
        solutionsHeading: t.solution,
        solutionsIntro: "Four pillars.",
        hero: HUB_COPY.en.solutionsHero,
        partnerCta: HUB_COPY.en.partnerCta,
        faq: HUB_COPY.en.solutionsFaq,
      },
      solutionsHubAr: {
        solutionsHeadingAr: ar.solution,
        solutionsIntroAr: "أربع ركائز.",
        heroAr: HUB_COPY.ar.solutionsHero,
        partnerCtaAr: HUB_COPY.ar.partnerCta,
        faqAr: HUB_COPY.ar.solutionsFaq,
      },
    },
  };
}

function siteSettings(variant) {
  if (variant === "empty" || variant === "null-acf") return { siteSettings: null };
  if (variant === "partial") {
    return { siteSettings: { siteGlobal: { contactEmail: null, contactPhone: null, socialLinks: null, footerTagline: null, socialHeading: null, legalName: null },
        siteGlobalAr: { footerTaglineAr: "  ", socialHeadingAr: null, legalNameAr: null },
      },
    };
  }
  return {
    siteSettings: {
      siteGlobal: {
        contactEmail: "connect@infoline.om",
        contactPhone: "+968 2416 2626",
        footerTagline: "Operations built in Oman. Technology that drives results. A partner, not just a provider.",
        socialHeading: "Connect with us",
        legalName: "INFOLINE LLC",
        socialLinks: [
          { platform: ["linkedin"], url: "https://www.linkedin.com/company/infolineoman/" },
          { platform: ["x"], url: "https://twitter.com/infoline_om" },
          { platform: ["instagram"], url: "https://www.instagram.com/infoline.om/" },
          { platform: ["facebook"], url: "https://www.facebook.com/InfolineOm/" },
          { platform: ["youtube"], url: "https://www.youtube.com/@Infoline_OM" },
        ],
      },
      siteGlobalAr: {
        footerTaglineAr: "عمليات صُنعت في عُمان. تقنية تصنع النتائج. شريك، لا مجرد مزوّد.",
        socialHeadingAr: "تابعنا على",
        legalNameAr: "إنفولاين ش.م.م",
      },
    },
  };
}

function defaultSocialImage(variant) {
  if (variant === "empty" || variant === "null-acf") return { seo: null };
  if (variant === "partial") return { seo: { openGraph: { defaultImage: null } } };
  return {
    seo: {
      openGraph: { defaultImage: { sourceUrl: "https://cms.example.test/wp-content/uploads/share.jpg" } },
    },
  };
}

/** Legal pages (Privacy Policy, Terms): one English page whose `translation(language: AR)` is the Arabic one. */
const LEGAL = {
  "/privacy-policy": {
    en: {
      title: "Privacy Policy",
      content: "<p>Stub intro: how Infoline handles personal data.</p><h2>Data we collect</h2><p>Stub English privacy body.</p><ul><li>Contact details</li></ul>",
    },
    ar: {
      title: "سياسة الخصوصية",
      content: "<p>مقدمة تجريبية: كيف تتعامل إنفولاين مع البيانات الشخصية.</p><h2>البيانات التي نجمعها</h2><p>نص تجريبي عربي لسياسة الخصوصية.</p>",
    },
  },
  "/terms-and-conditions": {
    en: {
      title: "Terms & Conditions",
      content: "<p>Stub intro: the terms of using this site.</p><h2>Use of the site</h2><p>Stub English terms body.</p>",
    },
    ar: {
      title: "الشروط والأحكام",
      content: "<p>مقدمة تجريبية: شروط استخدام هذا الموقع.</p><h2>استخدام الموقع</h2><p>نص تجريبي عربي للشروط والأحكام.</p>",
    },
  },
};

/**
 * Variants: empty = no such page; null-acf = page without usable fields;
 * partial = English page whose Arabic translation does not exist.
 */
function legalPage(variables, variant) {
  const page = LEGAL[variables?.uri];
  if (!page || variant === "empty") return { page: null };
  if (variant === "null-acf") return { page: { title: null, content: null, translation: null } };
  return { page: { ...page.en, translation: variant === "partial" ? null : page.ar } };
}

function companyProfile(variant) {
  const file = (name, size) => ({
    node: {
      mediaItemUrl: `${MEDIA}/${name}.pdf`,
      fileSize: size,
      mimeType: "application/pdf",
    },
  });
  if (variant === "empty" || variant === "null-acf") return { aboutSettings: null };
  if (variant === "partial") {
    return {
      aboutSettings: {
        companyProfile: {
          sectionHeading: null,
          sectionIntro: null,
          profileEnLabel: null,
          profileEnFile: null,
          profileArLabel: null,
          profileArFile: null,
        },
        companyProfileAr: { sectionHeadingAr: null, sectionIntroAr: null },
      },
    };
  }
  return {
    aboutSettings: {
      companyProfile: {
        sectionHeading: "Company profile",
        sectionIntro: "Download our profile.",
        profileEnLabel: "English",
        // WP returns the size as a number or a formatted string; cover both.
        profileEnFile: file("profile-en", 1048576),
        profileArLabel: "العربية",
        profileArFile: file("profile-ar", "2097152"),
      },
      companyProfileAr: {
        sectionHeadingAr: "ملف الشركة (تجريبي)",
        sectionIntroAr: "حمّل ملفنا التعريفي (نص تجريبي).",
      },
    },
  };
}

/* ------------------------------ Insights (CPT) ----------------------------- */

/** Scenario name: Arabic Insights are not published (see header). */
export const NO_ARABIC_INSIGHTS = "arabic-insights-unpublished";

/**
 * Cross-cutting scenario: 18 published clients (the live count). Every other
 * operation sees plain `full` data. Exercises logo layouts with many records.
 */
export const MANY_CLIENTS = "many-clients";
// (Partners ride along in the same `Clients` operation; see `NO_PARTNERS`.)

/**
 * Terms are language-neutral in the live CMS (no per-language term records), so
 * both locales carry the same English term names — deliberately not "translated".
 */
const INSIGHT_TYPES = { article: "Article", event: "Event", news: "News" };
const INSIGHT_TOPICS = {
  "ai-digital-acceleration": "AI & Digital Acceleration",
  "clarity-speed": "Clarity & Speed",
  "culture-excellence": "Culture Excellence",
  "value-growth": "Value Growth",
};

/** Scenario name: enough English and Arabic articles to need a second page (Load more). */
export const MANY_ARTICLES = "many-article-insights";

/** Extra articles for `MANY_ARTICLES`, older than every base row (still newest first). */
const EXTRA_ARTICLES = Array.from({ length: 14 }, (_, i) => ({
  slug: `bulk-article-${i + 1}`,
  type: "article",
  topic: null,
  date: `2026-08-${String(28 - i).padStart(2, "0")}T09:00:00`,
  featured: false,
  image: false,
  translated: false,
  title: { en: `Bulk article ${i + 1}`, ar: `مقال إضافي ${i + 1}` },
}));

/**
 * Scenario name: 80 newer English-only articles sit in front of the real ones, so
 * an Arabic term-side scan meets more than five consecutive pages (12 records
 * each) without a single Arabic record before it finds one.
 */
export const BURIED_ARABIC = "arabic-articles-buried";

/** English-only articles, newer than every base row. */
const ENGLISH_ONLY_ARTICLES = Array.from({ length: 80 }, (_, i) => ({
  slug: `english-only-${i + 1}`,
  type: "article",
  topic: null,
  englishOnly: true,
  date: `2026-12-${String(28 - (i % 28)).padStart(2, "0")}T${String(23 - Math.floor(i / 28)).padStart(2, "0")}:00:00`,
  featured: false,
  image: false,
  translated: false,
  title: { en: `English only ${i + 1}`, ar: "" },
}));

/** Newest first, as the CMS orders them (DATE DESC). EN and AR share the rows. */
const INSIGHT_ROWS = [
  {
    slug: "lead-article",
    type: "article",
    topic: "clarity-speed",
    date: "2026-10-12T09:00:00",
    featured: true,
    image: true,
    translated: true,
    // Exercises the detail renderer: heading, internal / external / hostile links, hostile markup.
    extraHtml:
      '<h2>What changed</h2>\n<p>See <a href="/services">our services</a>, <a href="https://example.test/report">the report</a> and <a href="javascript:alert(1)">bad</a>.</p>\n<script>window.__cmsXss = 1</script><p onclick="x()">Tail <img src=x onerror="y()"></p>\n',
    title: { en: "A score that had not moved in quarters", ar: "نتيجة لم تتحرك منذ أرباع" },
  },
  {
    slug: "event-conference",
    type: "event",
    topic: "clarity-speed",
    date: "2026-10-10T09:00:00",
    featured: false,
    image: true,
    translated: false,
    event: {
      eventStart: "2026-11-17T00:00:00+00:00",
      eventEnd: "2026-11-18T00:00:00+00:00",
      eventLocation: "Example Convention Centre, Muscat",
      eventUrl: "https://example.test/register",
    },
    title: { en: "Example CX Forum 2026", ar: "منتدى تجربة العملاء ٢٠٢٦" },
  },
  {
    slug: "news-update",
    type: "news",
    topic: "value-growth",
    date: "2026-10-05T09:00:00",
    featured: false,
    image: false,
    translated: false,
    title: { en: "Infoline renews its quality certification", ar: "إنفولاين تجدد شهادة الجودة" },
  },
  {
    slug: "event-open-ended",
    type: "event",
    topic: "ai-digital-acceleration",
    date: "2026-09-28T09:00:00",
    featured: false,
    image: false,
    translated: false,
    event: {
      eventStart: "2026-12-03T00:00:00+00:00",
      eventEnd: null,
      eventLocation: "Online",
      eventUrl: null,
    },
    title: { en: "Webinar with no end date", ar: "ندوة بلا موعد انتهاء" },
  },
  {
    slug: "minimal-article",
    type: "article",
    topic: null,
    date: "2026-09-01T09:00:00",
    featured: false,
    image: false,
    translated: false,
    minimal: true,
    title: { en: "A minimal article", ar: "مقال مختصر" },
  },
];

/** Every row any scenario can serve; ids are stable across scenarios. */
const ALL_INSIGHT_ROWS = [...INSIGHT_ROWS, ...EXTRA_ARTICLES, ...ENGLISH_ONLY_ARTICLES];
const rowsFor = (variant) =>
  variant === MANY_ARTICLES
    ? [...INSIGHT_ROWS, ...EXTRA_ARTICLES]
    : variant === BURIED_ARABIC
      ? [...ENGLISH_ONLY_ARTICLES, ...INSIGHT_ROWS]
      : INSIGHT_ROWS;
/** A row exists in `locale` unless it is an English-only article. */
const rowInLocale = (row, locale) => !(row.englishOnly && locale === "ar");

const OTHER = { en: "ar", ar: "en" };
const insightUri = (locale, slug) => `${prefix(locale)}/insights/${slug}/`;
const insightId = (locale, index) => (locale === "ar" ? 9100 : 9000) + index;

/** One Insight as the list selection returns it (`detail` adds body and SEO). */
function insightNode(row, locale, variant, detail) {
  const index = ALL_INSIGHT_ROWS.indexOf(row);
  const title = row.title[locale];
  const node = {
    databaseId: insightId(locale, index),
    title,
    slug: row.slug,
    uri: insightUri(locale, row.slug),
    date: row.date,
    excerpt: row.minimal ? null : `<p>${title}</p>\n`,
    language: { code: locale.toUpperCase() },
    translations: row.translated
      ? [{ uri: insightUri(OTHER[locale], row.slug), language: { code: OTHER[locale].toUpperCase() } }]
      : [],
    featuredImage: row.image ? img(`insight-${row.slug}`, title) : null,
    insightTypes: terms([INSIGHT_TYPES[row.type], row.type]),
    insightTopics: row.topic ? terms([INSIGHT_TOPICS[row.topic], row.topic]) : { nodes: [] },
    insightContent: { isFeatured: row.featured },
    eventDetails: row.event ?? null,
  };
  if (detail) {
    node.content = row.minimal ? null : `<p>${title}</p>\n<p>Body.</p>\n${row.extraHtml ?? ""}`;
    node.seo = row.minimal
      ? { title: null, metaDesc: "", opengraphTitle: null, opengraphDescription: null }
      : {
          title: `${title} - Infoline`,
          metaDesc: "",
          opengraphTitle: `${title} - Infoline`,
          opengraphDescription: title,
        };
  }
  if (variant === "null-acf") {
    return {
      ...node,
      excerpt: null,
      translations: null,
      featuredImage: null,
      insightTypes: null,
      insightTopics: null,
      insightContent: null,
      eventDetails: null,
      ...(detail ? { content: null, seo: null } : {}),
    };
  }
  if (variant === "partial") {
    return {
      ...node,
      excerpt: null,
      translations: [],
      featuredImage: { node: null },
      insightTypes: { nodes: [] },
      insightTopics: { nodes: [] },
      insightContent: { isFeatured: null },
      eventDetails: { eventStart: null, eventEnd: null, eventLocation: null, eventUrl: null },
      ...(detail
        ? {
            content: null,
            seo: { title: null, metaDesc: null, opengraphTitle: null, opengraphDescription: null },
          }
        : {}),
    };
  }
  return node;
}

/** Languages whose Insights exist for this variant. */
const insightLocales = (variant) => (variant === NO_ARABIC_INSIGHTS ? ["en"] : ["en", "ar"]);
/** The scenarios that change Insights data only (every other operation sees `full`). */
const isInsightScenario = (variant) => variant === NO_ARABIC_INSIGHTS || variant === MANY_ARTICLES || variant === BURIED_ARABIC;
/** The shape variant the node builders use (the scenario is not a shape). */
const shapeOf = (variant) => (isInsightScenario(variant) ? "full" : variant);

const encodeCursor = (index) => Buffer.from(`arrayconnection:${index}`).toString("base64");
const decodeCursor = (cursor) => {
  const match = /^arrayconnection:(\d+)$/.exec(Buffer.from(String(cursor), "base64").toString());
  return match ? Number(match[1]) : -1;
};

/** Cursor-paginated connection over already-ordered nodes (`first` defaults to 12). */
function connection(nodes, { first = 12, after } = {}) {
  const start = after ? decodeCursor(after) + 1 : 0;
  const page = nodes.slice(start, start + first);
  const end = start + page.length;
  return {
    pageInfo: {
      hasNextPage: end < nodes.length,
      endCursor: page.length ? encodeCursor(end - 1) : null,
    },
    nodes: page,
  };
}

/** Every language's Insights, newest first (EN before AR on equal dates), filtered by `keep`. */
function mixedInsightNodes(variant, keep) {
  return rowsFor(variant).filter(keep).flatMap((row) =>
    insightLocales(variant)
      .filter((locale) => rowInLocale(row, locale))
      .map((locale) => insightNode(row, locale, shapeOf(variant), false)),
  );
}

function insightsList(v, variant) {
  const locale = localeOfLanguage(v);
  const nodes =
    variant === "empty" || !insightLocales(variant).includes(locale)
      ? []
      : rowsFor(variant)
          .filter((row) => rowInLocale(row, locale))
          .map((row) => insightNode(row, locale, shapeOf(variant), false));
  return { insights: connection(nodes, v) };
}

/**
 * By-URI lookup. When the Arabic record is not published, Polylang answers an
 * `/ar/<slug>/` lookup with the ENGLISH record (observed on the live CMS); the
 * client's language check is what keeps it off an Arabic page.
 */
function insightByUri(v, variant) {
  if (variant === "empty") return { insight: null };
  const uri = String(v?.uri ?? "");
  const requested = localeOfUri(uri);
  const path = requested === "ar" ? uri.slice(3) : uri;
  const row = rowsFor(variant).find((r) => insightUri("en", r.slug) === path);
  if (!row) return { insight: null };
  const served = insightLocales(variant).includes(requested) ? requested : "en";
  return { insight: insightNode(row, served, shapeOf(variant), true) };
}

/** The CMS `count` spans every language. */
const termCount = (rows, variant) =>
  variant === "partial" ? null : rows.length * insightLocales(variant).length;

const rowsOfType = (slug, variant) => rowsFor(variant).filter((r) => r.type === slug);
const rowsOfTopic = (slug, variant) => rowsFor(variant).filter((r) => r.topic === slug);

const termNodes = (names, rowsOf, variant) =>
  variant === "empty"
    ? []
    : Object.entries(names).map(([slug, name]) => ({
        name,
        slug,
        count: termCount(rowsOf(slug, variant), variant),
      }));

/** Term-side listing: the connection cannot filter by language, so it mixes them. */
function termListing(root, names, rowsOf, v, variant) {
  const name = names[v?.slug];
  if (variant === "empty" || !name) return { [root]: null };
  const rows = rowsOf(v.slug, variant);
  return {
    [root]: {
      name,
      slug: v.slug,
      count: termCount(rows, variant),
      insights: connection(
        mixedInsightNodes(variant, (row) => rows.includes(row)),
        v,
      ),
    },
  };
}

/* ---------------------------- Navigation menus ----------------------------- */

/**
 * Mirrors the production menus (HEADER / FOOTER / LEGAL and their ___AR twins):
 * relative, locale-free URLs; footer groups are "#" parents with link children.
 * Item ids are shared across languages' shape but distinct per location.
 */
export const MENU_LABELS = {
  en: {
    header: ["Solutions", "Industries", "Case Studies", "Insights", "About", "Careers"],
    groups: [
      ["Solutions", ["CX & BPO", "Technology & Enterprise", "People & Finance", "All services"]],
      ["Industries", ["Government", "Telecom", "Energy & Utilities", "All sectors"]],
      ["Company", ["About", "Leadership", "Case studies", "Insights"]],
      ["Get in Touch", ["Partnership inquiry", "Vendor registration", "Careers & media", "Contact us"]],
    ],
    legal: ["Privacy policy", "Terms & Conditions"],
  },
  ar: {
    header: ["الحلول", "القطاعات", "دراسات الحالة", "رؤى", "من نحن", "الوظائف"],
    groups: [
      ["الحلول", ["تجربة العملاء والتعاون الخارجي", "التقنية والمؤسسات", "الأفراد والمالية", "جميع الخدمات"]],
      ["القطاعات", ["الحكومة", "الاتصالات", "الطاقة والمرافق", "جميع القطاعات"]],
      ["الشركة", ["من نحن", "القيادة", "دراسات الحالة", "الرؤى"]],
      ["تواصل معنا", ["استفسار شراكة", "تسجيل مورّد", "الوظائف والإعلام", "اتصل بنا"]],
    ],
    legal: ["سياسة الخصوصية", "الشروط والأحكام"],
  },
};
const HEADER_PATHS = ["/solutions", "/industries", "/case-studies", "/insights", "/about", "/careers"];
const GROUP_PATHS = [
  ["/solutions", "/solutions", "/solutions", "/solutions"],
  ["/industries", "/industries", "/industries", "/industries"],
  ["/about", "/about", "/case-studies", "/insights"],
  ["/contact", "/contact", "/careers", "/contact"],
];
const LEGAL_PATHS = ["/privacy-policy", "/terms-and-conditions"];

const menuItem = (databaseId, parentDatabaseId, order, label, path) => ({
  databaseId,
  parentDatabaseId,
  order,
  label,
  url: path,
  path,
  target: null,
});

function menuItems(location, variant) {
  if (variant === "empty" || variant === "null-acf") return { menuItems: { nodes: [] } };
  const locale = location.endsWith("___AR") ? "ar" : "en";
  const base = locale === "ar" ? 2000 : 1000;
  const labels = MENU_LABELS[locale];
  if (location.startsWith("HEADER")) {
    return {
      menuItems: { nodes: labels.header.map((l, i) => menuItem(base + i, null, i + 1, l, HEADER_PATHS[i])) },
    };
  }
  if (location.startsWith("LEGAL")) {
    return { menuItems: { nodes: labels.legal.map((l, i) => menuItem(base + i, null, i + 1, l, LEGAL_PATHS[i])) } };
  }
  const nodes = [];
  let order = 1;
  labels.groups.forEach(([title, links], g) => {
    const parent = base + g * 10;
    nodes.push(menuItem(parent, null, order++, title, "#"));
    links.forEach((l, i) => nodes.push(menuItem(parent + 1 + i, parent, order++, l, GROUP_PATHS[g][i])));
  });
  return { menuItems: { nodes } };
}

/* ------------------------------ Home Settings ------------------------------ */

/**
 * Home Settings options page (EN `homePage`, AR `homePageAr`). TEST CONTENT
 * ONLY: the live CMS fields are still empty (2026-11-18). The strings are the
 * copy the Home sections used to ship statically, kept so Figma comparisons stay
 * meaningful. Variants: empty = no options object; null-acf = both groups null;
 * partial = groups exist but every leaf is null and the repeaters are null.
 */
export const HOME_SETTINGS_FIXTURE = {
  "en": {
    "hero": {
      "headlineLead": "Customer operations built and managed in",
      "headlineAccent": "Oman.",
      "description": "CX operations, quality, training, workforce management, BI and technology — trusted, managed and delivered from Oman.",
      "image": {
        "node": {
          "sourceUrl": "http://127.0.0.1:3199/stub-media/home-hero.webp",
          "altText": ""
        }
      },
      "imageAlt": "Infoline consultants leading a client workshop in Muscat",
      "primaryLabel": "Talk to Our Team",
      "primaryUrl": "/contact",
      "secondaryLabel": "Book a CX Workshop",
      "secondaryUrl": "/contact"
    },
    "stats": [
      {
        "value": "22",
        "unit": "yrs",
        "label": "Operating in Oman since 2004"
      },
      {
        "value": "68",
        "unit": null,
        "label": "Clients across six sectors"
      },
      {
        "value": "400+",
        "unit": null,
        "label": "Omani agents ready to assist you"
      },
      {
        "value": "6M+",
        "unit": null,
        "label": "Customer transactions a year"
      }
    ],
    "clientsSection": {
      "eyebrow": "Trust built on proof",
      "title": "Trusted by Oman's ministries, authorities and national institutions",
      "description": "Contracted service relationships, grouped by sector. Public authorities carry the largest share of our delivered volume."
    },
    "whatWeDoSection": {
      "eyebrow": "What we do",
      "title": "Everything your operation needs.",
      "description": "Eight capabilities. One accountable partner. From frontline operations to the technology behind them."
    },
    "industriesSection": {
      "eyebrow": "Industries",
      "title": "If you think in sectors, start here instead.",
      "description": "Each sector page names the operations we already run there, the regulatory constraints we work inside, and the client results we can put in front of an evaluation committee."
    },
    "partnersSection": {
      "eyebrow": "Partners",
      "title": "Clients buy our service. Partners build the platform underneath it.",
      "description": "Our technology partners bring the platforms, infrastructure and specialist expertise that support the services we deliver."
    }
  },
  "ar": {
    "heroAr": {
      "headlineLead": "عمليات عملاء تُبنى وتُدار في",
      "headlineAccent": "عُمان.",
      "description": "عمليات تجربة العملاء والجودة والتدريب وإدارة القوى العاملة وذكاء الأعمال والتقنية — موثوقة ومُدارة ومقدَّمة من عُمان.",
      "image": {
        "node": {
          "sourceUrl": "http://127.0.0.1:3199/stub-media/home-hero.webp",
          "altText": ""
        }
      },
      "imageAlt": "مستشارو إنفولاين يقودون ورشة عمل مع عميل في مسقط",
      "primaryLabel": "تحدث إلى فريقنا",
      "primaryUrl": "/contact",
      "secondaryLabel": "احجز ورشة تجربة العملاء",
      "secondaryUrl": "/contact"
    },
    "statsAr": [
      {
        "value": "22",
        "unit": "سنة",
        "label": "نعمل في عُمان منذ 2004"
      },
      {
        "value": "68",
        "unit": null,
        "label": "عميلاً عبر ستة قطاعات"
      },
      {
        "value": "400+",
        "unit": null,
        "label": "موظف جاهز لمساعدتك"
      },
      {
        "value": "6M+",
        "unit": null,
        "label": "معاملة عملاء سنويًا"
      }
    ],
    "clientsSectionAr": {
      "eyebrow": "ثقة مبنية على الإثبات",
      "title": "وزارات سلطنة عُمان وهيئاتها ومؤسساتها الوطنية تثق بنا",
      "description": "علاقات خدمة تعاقدية مصنَّفة حسب القطاع. تحمل الجهات العامة أكبر حصة من حجم أعمالنا."
    },
    "whatWeDoSectionAr": {
      "eyebrow": "ما نقوم به",
      "title": "كل ما تحتاجه عملياتك.",
      "description": "ثماني قدرات. شريك واحد مسؤول. من عمليات الخطوط الأمامية إلى التقنية التي تقف خلفها."
    },
    "industriesSectionAr": {
      "eyebrow": "القطاعات",
      "title": "إذا كنت تفكر بالقطاعات، ابدأ من هنا.",
      "description": "تسمّي كل صفحة قطاع العمليات التي نشغّلها هناك، والقيود التنظيمية التي نعمل ضمنها، ونتائج العملاء التي نضعها أمام لجنة التقييم."
    },
    "partnersSectionAr": {
      "eyebrow": "الشركاء",
      "title": "العملاء يشترون خدمتنا. الشركاء يبنون المنصة التي تحتها.",
      "description": "تسمي كل صفحة قطاع العمليات التي نشغّلها هناك، والقيود التنظيمية التي نعمل ضمنها، ونتائج العملاء التي نضعها أمام لجنة تقييم."
    }
  }
};

const HOME_PARTIAL_SECTION = { eyebrow: null, title: null, description: null };

function homeSettings(variant) {
  if (variant === "empty") return { homeSettings: null };
  if (variant === "null-acf") return { homeSettings: { homePage: null, homePageAr: null } };
  if (variant === "partial") {
    const hero = {
      headlineLead: null,
      headlineAccent: null,
      description: null,
      image: null,
      imageAlt: null,
      primaryLabel: null,
      primaryUrl: null,
      secondaryLabel: null,
      secondaryUrl: null,
    };
    return {
      homeSettings: {
        homePage: {
          hero,
          stats: null,
          clientsSection: HOME_PARTIAL_SECTION,
          whatWeDoSection: HOME_PARTIAL_SECTION,
          industriesSection: HOME_PARTIAL_SECTION,
          partnersSection: HOME_PARTIAL_SECTION,
        },
        homePageAr: {
          heroAr: hero,
          statsAr: null,
          clientsSectionAr: HOME_PARTIAL_SECTION,
          whatWeDoSectionAr: HOME_PARTIAL_SECTION,
          industriesSectionAr: HOME_PARTIAL_SECTION,
          partnersSectionAr: HOME_PARTIAL_SECTION,
        },
      },
    };
  }
  return { homeSettings: { homePage: HOME_SETTINGS_FIXTURE.en, homePageAr: HOME_SETTINGS_FIXTURE.ar } };
}

/**
 * About page options group (EN `aboutPage`, AR `aboutPageAr`, every group suffixed
 * `Ar`). TEST CONTENT ONLY, with fictional people, not the live copy. The
 * strings are the copy the About sections used to ship statically, so Figma
 * comparisons stay meaningful; the media point at repo assets served by the stub
 * (see server.mjs). Capability items follow the interpretation title = figure,
 * description = caption. Variants: empty = no options object; null-acf = both groups
 * null; partial = groups exist but every leaf is null and the repeaters are null.
 */
export const ABOUT_PAGE_FIXTURE = {
  "en": {
    "hero": {
      "eyebrow": "About Infoline",
      "title": "Running customer operations from Oman since 2004",
      "description": "Part of Omantel Group, based at Knowledge Oasis Muscat.",
      "poster": {
        "node": {
          "sourceUrl": "http://127.0.0.1:3199/stub-media/about-hero-poster.jpg",
          "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-hero-poster.jpg",
          "altText": "",
          "mimeType": "image/jpeg"
        }
      },
      "video": {
        "node": {
          "sourceUrl": "http://127.0.0.1:3199/stub-media/about-hero.webm",
          "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-hero.webm",
          "altText": "",
          "mimeType": "video/webm"
        }
      }
    },
    "whoWeAre": {
      "heading": "About Infoline, Journey and Commitment",
      "body": "Since 2004, Infoline has built its role as a trusted operations partner in Oman. Today, we combine local understanding, operational expertise and technology to help organisations deliver with greater confidence and measurable performance.\n\nWe work with government and enterprise organisations across customer operations, CX transformation, quality, training, business intelligence, workforce management, technology services and HR outsourcing.",
      "highlights": [
        {
          "text": "Fixture highlight, not shown in the design"
        }
      ],
      "image": {
        "node": {
          "sourceUrl": "http://127.0.0.1:3199/stub-media/about-who.jpg",
          "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-who.jpg",
          "altText": "",
          "mimeType": "image/jpeg"
        }
      }
    },
    "accountability": {
      "heading": "Accountability for outcomes, not just capacity",
      "intro": "Our story is no longer only about outsourced capacity. It is about taking accountability for outcomes, service level, quality, workforce performance, customer feedback and the operating model behind them. We work with government and enterprise organisations across customer operations, CX transformation, quality, training, business intelligence, workforce management, technology services and HR outsourcing.",
      "items": [
        {
          "title": "We operate, not only advise",
          "description": null
        },
        {
          "title": "We measure performance against agreed numbers",
          "description": null
        },
        {
          "title": "We connect people, data, and tech in one model.",
          "description": null
        },
        {
          "title": "We build Omani capability and careers",
          "description": null
        }
      ]
    },
    "scale": {
      "heading": "Scale at a glance",
      "description": "Test description for the scale section.",
      "items": [
        {
          "value": "1,400+",
          "label": "Employees across business verticals"
        },
        {
          "value": "68",
          "label": "Clients across six sectors"
        },
        {
          "value": "6M",
          "label": "Customer transactions processed annually"
        },
        {
          "value": "400+",
          "label": "Agents across accounts"
        },
        {
          "value": "250",
          "label": "Seats at Knowledge Oasis Muscat, with extensibility"
        },
        {
          "value": "4",
          "label": "Live service languages: Arabic, English, Urdu and Bengali"
        }
      ]
    },
    "credentials": {
      "heading": "ISO 9001:2015 quality management, with COPC-certified personnel embedded across operations",
      "description": "Infoline operates under an ISO 9001:2015 certified quality management system and has COPC-certified personnel embedded across operations. COPC applies to certified personnel, not as a company-wide certification.",
      "items": [
        {
          "title": "ISO 9001:2015",
          "issuer": "Quality management",
          "description": null,
          "logo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-badge1.png",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-badge1.png",
              "altText": "ISO 9001:2015",
              "mimeType": "image/png"
            }
          }
        },
        {
          "title": "COPC Certified",
          "issuer": "COPC certified personnel",
          "description": null,
          "logo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-badge2.png",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-badge2.png",
              "altText": "COPC Certified",
              "mimeType": "image/png"
            }
          }
        }
      ]
    },
    "vision": {
      "heading": "To make customer and business operations more trusted, intelligent and measurable, from Oman",
      "statement": "For organisations that expect better service and stronger performance",
      "pillars": [
        {
          "title": "Our mission",
          "description": "we bring together people, process, technology and data to run and improve customer and business operations, building local capability while delivering outcomes organisations can see and measure."
        }
      ]
    },
    "capability": {
      "heading": "Building capability in Oman, from entry level to leadership",
      "intro": "Infoline's people model is built around developing capability locally, from entry-level customer operations through supervisory, quality, training, workforce and management roles.",
      "items": [
        {
          "title": "80%+",
          "description": "Omanisation"
        },
        {
          "title": "100%",
          "description": "Omani middle management"
        },
        {
          "title": "45",
          "description": "Omanis promoted in 2026"
        }
      ]
    },
    "leadership": {
      "hideSection": false,
      "heading": "Leadership",
      "intro": "A Board and executive team who set the direction and keep delivery close to clients, people and the market.",
      "members": [
        {
          "name": "Test Person",
          "role": "Chairman",
          "group": ["board"],
          "bio": "<p>Fictional test biography: it describes no real person.</p><ul><li>First sample point.</li><li>Second sample point.</li></ul>",
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "Test Person",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 471, "height": 516 },
              "portrait": { "photoIsCutout": true }
            }
          }
        },
        {
          "name": "Salim Al Hinai",
          "role": "Board Member",
          "group": ["board"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "Salim Al Hinai",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "Hamad Al Rawahi",
          "role": "Board Member",
          "group": ["board"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "Hamad Al Rawahi",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "Saif Al Amri",
          "role": "Board Member",
          "group": ["board"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "Saif Al Amri",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "Bassim Al Kindi",
          "role": "Board Member",
          "group": ["board"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "Bassim Al Kindi",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "Yousuf Al Harthy",
          "role": "Chief Executive Officer",
          "group": ["ceo"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "Yousuf Al Harthy",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "Adil Al Maskari",
          "role": "Finance Director",
          "group": ["executive"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "Adil Al Maskari",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "Kamal Al Balushi",
          "role": "Operations Director",
          "group": ["executive"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "Kamal Al Balushi",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "Nabil Al Lawati",
          "role": "VP, Business Development",
          "group": ["executive"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "Nabil Al Lawati",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "Dr. Mohammed El Badri",
          "role": "Chief Strategist, CEO Office",
          "group": ["executive"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "Dr. Mohammed El Badri",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        }
      ]
    },
    "closingCta": {
      "heading": "Want to know how we can support your organisation?",
      "description": "Start with your current operation and the outcome you need.",
      "primaryLabel": "Talk to Our Team",
      "primaryUrl": "/contact",
      "secondaryLabel": "Explore Our Capabilities",
      "secondaryUrl": "/solutions"
    }
  },
  "ar": {
    "heroAr": {
      "eyebrow": "عن إنفولاين",
      "title": "نشغّل عمليات العملاء من عُمان منذ 2004",
      "description": "جزء من مجموعة عمانتل، ومقرّها واحدة المعرفة مسقط.",
      "poster": {
        "node": {
          "sourceUrl": "http://127.0.0.1:3199/stub-media/about-hero-poster.jpg",
          "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-hero-poster.jpg",
          "altText": "",
          "mimeType": "image/jpeg"
        }
      },
      "video": {
        "node": {
          "sourceUrl": "http://127.0.0.1:3199/stub-media/about-hero.webm",
          "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-hero.webm",
          "altText": "",
          "mimeType": "video/webm"
        }
      }
    },
    "whoWeAreAr": {
      "heading": "منذ 2004، بنت إنفولاين دورها كشريك عمليات موثوق في عُمان",
      "body": "تأسست إنفولاين عام 2004، وأمضت أكثر من عقدين في تشغيل عمليات العملاء والأعمال للمؤسسات في عُمان. واليوم، وكجزء من مجموعة عمانتل، نجمع التسليم التشغيلي وقدرة تجربة العملاء والتقنية من مقرّنا في واحة المعرفة مسقط.\n\nنعمل مع المؤسسات الحكومية وشركات القطاع الخاص في عمليات العملاء، وتحويل تجربة العميل، والجودة، والتدريب، وذكاء الأعمال، وإدارة القوى العاملة، والخدمات التقنية، واستخدام الموارد البشرية.",
      "highlights": [
        {
          "text": "إبراز تجريبي، غير ظاهر في التصميم"
        }
      ],
      "image": {
        "node": {
          "sourceUrl": "http://127.0.0.1:3199/stub-media/about-who.jpg",
          "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-who.jpg",
          "altText": "",
          "mimeType": "image/jpeg"
        }
      }
    },
    "accountabilityAr": {
      "heading": "المسؤولية عن النتائج، لا عن الطاقة الاستيعابية فقط",
      "intro": "لم تعد قصتنا تتعلق بالطاقة الاستيعابية المسندة إليها فقط، بل بتحمّل المسؤولية عن النتائج، مستوى الخدمة، الجودة، أداء القوى العاملة، ملاحظات العملاء ونموذج التشغيل الذي يقف خلفها. نعمل مع المؤسسات الحكومية وشركات القطاع الخاص في عمليات العملاء، وتحويل تجربة العميل، والجودة، والتدريب، وذكاء الأعمال، وإدارة القوى العاملة، والخدمات التقنية، واستخدام الموارد البشرية.",
      "items": [
        {
          "title": "نشغّل العمليات، لا نكتفي بتقديم المشورة",
          "description": null
        },
        {
          "title": "نقيس الأداء وفق أرقام متفق عليها",
          "description": null
        },
        {
          "title": "نربط الأفراد والبيانات والتقنية في نموذج واحد",
          "description": null
        },
        {
          "title": "نبني القدرات والمسارات المهنية العُمانية",
          "description": null
        }
      ]
    },
    "scaleAr": {
      "heading": "الحجم في لمحة",
      "description": "نص تجريبي لوصف قسم الحجم.",
      "items": [
        {
          "value": "1,400+",
          "label": "موظفاً عبر الأقسام التشغيلية"
        },
        {
          "value": "68",
          "label": "عميلاً عبر ستة قطاعات"
        },
        {
          "value": "6M",
          "label": "معاملة عملاء تُعالج سنوياً"
        },
        {
          "value": "400+",
          "label": "موظف مركز اتصال عبر الحسابات"
        },
        {
          "value": "250",
          "label": "مقعداً في واحدة المعرفة مسقط، مع قابلية للتوسع"
        },
        {
          "value": "4",
          "label": "لغات خدمة مباشرة: العربية والإنجليزية والأردية والبنغالية"
        }
      ]
    },
    "credentialsAr": {
      "heading": "ISO 9001:2015 لإدارة الجودة، مع أفراد معتمدين وفق COPC مدمجين عبر العمليات",
      "description": "تعمل إنفولاين وفق نظام إدارة جودة معتمد وفق ISO 9001:2015، ولديها أفراد معتمدون وفق COPC مدمجون عبر العمليات. ينطبق COPC على الأفراد المعتمدين، وليس كاعتماد على مستوى الشركة بأكملها.",
      "items": [
        {
          "title": "ISO 9001:2015",
          "issuer": "إدارة الجودة",
          "description": null,
          "logo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-badge1.png",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-badge1.png",
              "altText": "ISO 9001:2015",
              "mimeType": "image/png"
            }
          }
        },
        {
          "title": "معتمد COPC",
          "issuer": "أفراد معتمدون من COPC",
          "description": null,
          "logo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-badge2.png",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-badge2.png",
              "altText": "معتمد COPC",
              "mimeType": "image/png"
            }
          }
        }
      ]
    },
    "visionAr": {
      "heading": "أن نجعل عمليات العملاء والأعمال أكثر ثقة وذكاءً وقابلية للقياس، من عُمان",
      "statement": "للمؤسسات التي تتوقع خدمة أفضل وأداءً أقوى",
      "pillars": [
        {
          "title": "رسالتنا",
          "description": "نجمع الأفراد والعمليات والتقنية والبيانات لتشغيل وتحسين عمليات العملاء والأعمال، فنبني القدرة المحلية بينما نقدّم نتائج تراها المؤسسات وتقيسها."
        }
      ]
    },
    "capabilityAr": {
      "heading": "بناء القدرات في عُمان، من المستوى المبتدئ إلى القيادة",
      "intro": "يقوم نموذج الأفراد في إنفولاين على تنمية القدرات محلياً، من عمليات العملاء عند المستوى المبتدئ مروراً بوظائف الإشراف والجودة والتدريب والقوى العاملة والإدارة.",
      "items": [
        {
          "title": "80%+",
          "description": "العُمنة"
        },
        {
          "title": "100%",
          "description": "الإدارة الوسطى العُمانية"
        },
        {
          "title": "45",
          "description": "عُمانياً تمت ترقيتهم في 2026"
        }
      ]
    },
    "leadershipAr": {
      "hideSection": false,
      "heading": "القيادة",
      "intro": "مجلس إدارة وفريق تنفيذي يحددون الاتجاه ويبقون التسليم قريباً من العملاء والأفراد والسوق.",
      "members": [
        {
          "name": "شخص تجريبي",
          "role": "رئيس مجلس الإدارة",
          "group": ["board"],
          "bio": "<p>سيرة تجريبية للاختبار لا تصف شخصًا حقيقيًا.</p><ul><li>نقطة تجريبية أولى.</li><li>نقطة تجريبية ثانية.</li></ul>",
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "شخص تجريبي",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 471, "height": 516 },
              "portrait": { "photoIsCutout": true }
            }
          }
        },
        {
          "name": "سالم الهنائي",
          "role": "عضو مجلس الإدارة",
          "group": ["board"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "سالم الهنائي",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "حمد الرواحي",
          "role": "عضو مجلس الإدارة",
          "group": ["board"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "حمد الرواحي",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "سيف العامري",
          "role": "عضو مجلس الإدارة",
          "group": ["board"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "سيف العامري",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "باسم الكندي",
          "role": "عضو مجلس الإدارة",
          "group": ["board"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "باسم الكندي",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "يوسف الحارثي",
          "role": "الرئيس التنفيذي",
          "group": ["ceo"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "يوسف الحارثي",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "عادل المسكري",
          "role": "المدير المالي",
          "group": ["executive"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "عادل المسكري",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "كمال البلوشي",
          "role": "مدير العمليات",
          "group": ["executive"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "كمال البلوشي",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "نبيل اللواتي",
          "role": "نائب الرئيس لتطوير الأعمال",
          "group": ["executive"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "نبيل اللواتي",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        },
        {
          "name": "د. محمد البدري",
          "role": "الاستراتيجي الرئيسي، مكتب الرئيس التنفيذي",
          "group": ["executive"],
          "bio": null,
          "photo": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/about-leader.jpg",
              "altText": "د. محمد البدري",
              "mimeType": "image/jpeg",
              "mediaDetails": { "width": 314, "height": 344 },
              "portrait": { "photoIsCutout": false }
            }
          }
        }
      ]
    },
    "closingCtaAr": {
      "heading": "تريد معرفة كيف يمكننا دعم مؤسستك؟",
      "description": "نردّ خلال يوم عمل واحد.",
      "primaryLabel": "تحدّث مع فريقنا",
      "primaryUrl": "/contact",
      "secondaryLabel": "Explore Our Capabilities",
      "secondaryUrl": "/solutions"
    }
  }
};

const ABOUT_PARTIAL = {
  hero: { eyebrow: null, title: null, description: null, poster: null, video: null },
  whoWeAre: { heading: null, body: null, highlights: null, image: null },
  accountability: { heading: null, intro: null, items: null },
  scale: { heading: null, description: null, items: null },
  credentials: { heading: null, description: null, items: null },
  vision: { heading: null, statement: null, pillars: null },
  capability: { heading: null, intro: null, items: null },
  leadership: { hideSection: null, heading: null, intro: null, members: null },
  closingCta: { heading: null, description: null, primaryLabel: null, primaryUrl: null, secondaryLabel: null, secondaryUrl: null },
};

function aboutPage(variant) {
  if (variant === "empty") return { aboutSettings: null };
  if (variant === "null-acf") return { aboutSettings: { aboutPage: null, aboutPageAr: null } };
  if (variant === "partial") {
    return {
      aboutSettings: {
        aboutPage: ABOUT_PARTIAL,
        aboutPageAr: Object.fromEntries(Object.entries(ABOUT_PARTIAL).map(([k, v]) => [`${k}Ar`, v])),
      },
    };
  }
  return { aboutSettings: { aboutPage: ABOUT_PAGE_FIXTURE.en, aboutPageAr: ABOUT_PAGE_FIXTURE.ar } };
}

/**
 * Careers page options group (EN `careersPage`, AR `careersPageAr`, every group
 * suffixed `Ar`). TEST CONTENT ONLY: the live CMS fields are still empty
 * (2026-11-18). The strings are the copy the Careers sections used to ship
 * statically, so Figma comparisons stay meaningful; the media point at repo assets
 * served by the stub (see server.mjs). Capability items follow the interpretation
 * title = figure, description = caption. Variants: empty = no options object;
 * null-acf = both groups null; partial = groups exist but every leaf is null and
 * the repeaters are null.
 */
export const CAREERS_PAGE_FIXTURE = {
  "en": {
    "hero": {
      "eyebrow": "Careers",
      "title": "Build your career with a trusted team",
      "description": "At Infoline, trust starts with our people. Join teams that run real customer operations, solve real service challenges and grow through learning, responsibility and progression.",
      "image": {
        "node": {
          "sourceUrl": "http://127.0.0.1:3199/stub-media/careers-hero.jpg",
          "mediaItemUrl": "http://127.0.0.1:3199/stub-media/careers-hero.jpg",
          "altText": "",
          "mimeType": "image/jpeg"
        }
      }
    },
    "capability": {
      "heading": "Capability built locally, and promoted from within",
      "intro": "The current catalogue states that 80%+ of the workforce is Omani, that middle-management supervisory and specialist roles are held by Omanis, and that 45 Omanis had been promoted in 2026 at the time of the catalogue.",
      "items": [
        {
          "title": "80%+",
          "description": "Of the workforce is Omani"
        },
        {
          "title": "100%",
          "description": "Middle-management supervisory and specialist roles held by Omanis"
        },
        {
          "title": "45",
          "description": "Omanis promoted in 2026"
        }
      ]
    },
    "whyJoin": {
      "heading": "Learn customer operations by doing the work",
      "intro": "Infoline is a place to learn customer operations by doing the work: serving customers, understanding performance, improving quality, building knowledge and growing into specialist and leadership roles.",
      "benefits": [
        {
          "benefitTitle": "Real operational responsibility",
          "benefitDescription": "Test description 1",
          "icon": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/careers-icon-1.png",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/careers-icon-1.png",
              "altText": "",
              "mimeType": "image/png"
            }
          }
        },
        {
          "benefitTitle": "Learning tied to the job",
          "benefitDescription": "Test description 2",
          "icon": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/careers-icon-2.png",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/careers-icon-2.png",
              "altText": "",
              "mimeType": "image/png"
            }
          }
        },
        {
          "benefitTitle": "Paths into quality, training, workforce",
          "benefitDescription": "Test description 3",
          "icon": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/careers-icon-3.png",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/careers-icon-3.png",
              "altText": "",
              "mimeType": "image/png"
            }
          }
        },
        {
          "benefitTitle": "A workplace building Omani capability",
          "benefitDescription": "Test description 4",
          "icon": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/careers-icon-4.png",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/careers-icon-4.png",
              "altText": "",
              "mimeType": "image/png"
            }
          }
        }
      ]
    },
    "traits": {
      "heading": "Service mindset, and the ability to work to measurable standards",
      "intro": null,
      "items": [
        {
          "title": "Service mindset",
          "description": null
        },
        {
          "title": "Language & communication",
          "description": null
        },
        {
          "title": "Learning agility",
          "description": null
        },
        {
          "title": "Resilience",
          "description": null
        },
        {
          "title": "Accuracy",
          "description": null
        },
        {
          "title": "Digital confidence",
          "description": null
        }
      ]
    },
    "closingCta": {
      "heading": "Don't see your fit?",
      "description": "Reach out anyway, tell us what you do and where you'd like to grow.",
      "primaryLabel": "Send a general application",
      "primaryUrl": "/contact",
      "secondaryLabel": "View open roles",
      "secondaryUrl": "#vacancies"
    }
  },
  "ar": {
    "heroAr": {
      "eyebrow": "الوظائف",
      "title": "ابنِ مسيرتك المهنية مع فريق موثوق",
      "description": "في إنفولاين، الثقة تبدأ من كوادرنا. انضم إلى فرق تُدير عمليات حقيقية لخدمة العملاء، وتعالج تحديات خدمة حقيقية، وتنمو من خلال التعلّم والمسؤولية والترقّي.",
      "image": {
        "node": {
          "sourceUrl": "http://127.0.0.1:3199/stub-media/careers-hero.jpg",
          "mediaItemUrl": "http://127.0.0.1:3199/stub-media/careers-hero.jpg",
          "altText": "",
          "mimeType": "image/jpeg"
        }
      }
    },
    "capabilityAr": {
      "heading": "قدرات تُبنى محليًا وتُرقّى من الداخل",
      "intro": "يفيد الكتالوج الحالي بأن أكثر من 80% من القوى العاملة عُمانيون، وأن الأدوار الإشرافية الإدارية الوسطى والأدوار التخصصية يشغلها عُمانيون، وأن 45 عُمانيًا تمت ترقيتهم في 2026 وقت إعداد الكتالوج.",
      "items": [
        {
          "title": "80%+",
          "description": "من القوى العاملة عُمانيون"
        },
        {
          "title": "100%",
          "description": "الأدوار الإشرافية الإدارية الوسطى والتخصصية يشغلها عُمانيون"
        },
        {
          "title": "45",
          "description": "عُمانيًا تمت ترقيتهم في 2026"
        }
      ]
    },
    "whyJoinAr": {
      "heading": "تعلّم عمليات خدمة العملاء من خلال العمل الفعلي",
      "intro": "إنفولاين مكانٌ لتتعلّم عمليات خدمة العملاء من خلال العمل الفعلي: خدمة العملاء، وفهم الأداء، وتحسين الجودة، وبناء المعرفة، والنمو نحو الأدوار التخصصية والقيادية.",
      "benefits": [
        {
          "benefitTitle": "مسؤولية تشغيلية حقيقية",
          "benefitDescription": null,
          "icon": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/careers-icon-1.png",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/careers-icon-1.png",
              "altText": "",
              "mimeType": "image/png"
            }
          }
        },
        {
          "benefitTitle": "تعلّم مرتبط بالعمل",
          "benefitDescription": null,
          "icon": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/careers-icon-2.png",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/careers-icon-2.png",
              "altText": "",
              "mimeType": "image/png"
            }
          }
        },
        {
          "benefitTitle": "مسارات نحو الجودة والتدريب وإدارة القوى العاملة",
          "benefitDescription": null,
          "icon": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/careers-icon-3.png",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/careers-icon-3.png",
              "altText": "",
              "mimeType": "image/png"
            }
          }
        },
        {
          "benefitTitle": "بيئة عمل تركّز على بناء القدرات العُمانية",
          "benefitDescription": null,
          "icon": {
            "node": {
              "sourceUrl": "http://127.0.0.1:3199/stub-media/careers-icon-4.png",
              "mediaItemUrl": "http://127.0.0.1:3199/stub-media/careers-icon-4.png",
              "altText": "",
              "mimeType": "image/png"
            }
          }
        }
      ]
    },
    "traitsAr": {
      "heading": "عقلية الخدمة، والقدرة على العمل وفق معايير قابلة للقياس",
      "intro": null,
      "items": [
        {
          "title": "عقلية الخدمة",
          "description": null
        },
        {
          "title": "اللغة والتواصل",
          "description": null
        },
        {
          "title": "سرعة التعلّم",
          "description": null
        },
        {
          "title": "الصمود",
          "description": null
        },
        {
          "title": "الدقة",
          "description": null
        },
        {
          "title": "الثقة الرقمية",
          "description": null
        }
      ]
    },
    "closingCtaAr": {
      "heading": "لم تجد الوظيفة المناسبة؟",
      "description": "تواصل معنا على أي حال، وأخبرنا بما تفعله وأين تودّ أن تنمو.",
      "primaryLabel": "أرسل طلبًا عامًا",
      "primaryUrl": "/contact",
      "secondaryLabel": "استعرض الوظائف المتاحة",
      "secondaryUrl": "#vacancies"
    }
  }
};

const CAREERS_PARTIAL = {
  hero: { eyebrow: null, title: null, description: null, image: null },
  capability: { heading: null, intro: null, items: null },
  whyJoin: { heading: null, intro: null, benefits: null },
  traits: { heading: null, intro: null, items: null },
  closingCta: { heading: null, description: null, primaryLabel: null, primaryUrl: null, secondaryLabel: null, secondaryUrl: null },
};

function careersPage(variant) {
  if (variant === "empty") return { careersSettings: null };
  if (variant === "null-acf") return { careersSettings: { careersPage: null, careersPageAr: null } };
  if (variant === "partial") {
    return {
      careersSettings: {
        careersPage: CAREERS_PARTIAL,
        careersPageAr: Object.fromEntries(Object.entries(CAREERS_PARTIAL).map(([k, v]) => [`${k}Ar`, v])),
      },
    };
  }
  return { careersSettings: { careersPage: CAREERS_PAGE_FIXTURE.en, careersPageAr: CAREERS_PAGE_FIXTURE.ar } };
}

/* ------------------------------- Resolution -------------------------------- */

export const VARIANTS = ["full", "empty", "null-acf", "partial"];

const localeOfLanguage = (variables) => (variables?.language === "AR" ? "ar" : "en");
const localeOfUri = (uri) => (typeof uri === "string" && uri.startsWith("/ar/") ? "ar" : "en");

/** Entity row for a by-URI query, or null when the CMS has no such entry. */
function byUri(build, key, variables, variant) {
  if (variant === "empty") return null;
  const locale = localeOfUri(variables?.uri);
  return variables?.uri === uris(locale)[key] ? build(locale, variant) : null;
}

const list = (rows) => ({ nodes: rows });

/**
 * Operation name -> `data` for a variant, or `undefined` when the stub has no
 * fixture for the operation (the server reports that as a GraphQL error and
 * records it as unhandled).
 */
const OPERATIONS = {
  ServiceByUri: (v, variant) => ({ service: byUri(service, "service", v, variant) }),
  Services: (v, variant) => ({
    services: {
      pageInfo: { hasNextPage: false, endCursor: null },
      nodes: variant === "empty" ? [] : [serviceListItem(localeOfLanguage(v), variant)],
    },
  }),
  CaseStudyByUri: (v, variant) => ({ caseStudy: byUri(caseStudy, "caseStudy", v, variant) }),
  CaseStudies: (v, variant) => ({
    caseStudies: list(variant === "empty" ? [] : caseStudyList(localeOfLanguage(v), variant)),
  }),
  SolutionByUri: (v, variant) => ({ solution: byUri(solutionByUri, "solution", v, variant) }),
  Solutions: (v, variant) => ({
    solutions: list(variant === "empty" ? [] : solutionList(localeOfLanguage(v), variant)),
  }),
  IndustryByUri: (v, variant) => ({ industry: byUri(industry, "industry", v, variant) }),
  Industries: (v, variant) => ({
    industries: list(variant === "empty" ? [] : industryList(localeOfLanguage(v), variant)),
  }),
  Clients: (v, variant) => {
    if (variant === "empty") return { clients: list([]) };
    const locale = localeOfLanguage(v);
    // Scenarios are `full` data apart from what they name.
    const shape = variant === MANY_CLIENTS || variant === NO_PARTNERS ? "full" : variant;
    const clients =
      variant === MANY_CLIENTS
        ? Array.from({ length: 18 }, (_, i) => {
            const base = client(locale, "full");
            return { ...base, id: `${base.id}-${i}`, databaseId: 100 + i, slug: `${base.slug}-${i}`, title: `${base.title} ${i + 1}` };
          })
        : [client(locale, shape)];
    // The live CMS serves both classifications from one list; `no-partners` mirrors it today.
    const extra = variant === NO_PARTNERS ? [] : partners(locale, shape);
    return { clients: list([...clients, ...extra]) };
  },
  Hubs: (_v, variant) => hubs("en", variant),
  HomeSettings: (_v, variant) => homeSettings(variant),
  AboutPage: (_v, variant) => aboutPage(variant),
  CareersPage: (_v, variant) => careersPage(variant),
  Careers: (v, variant) => ({
    careers: list(variant === "empty" ? [] : [career(localeOfLanguage(v), variant)]),
  }),
  Posts: (v, variant) => ({
    posts: list(variant === "empty" ? [] : [post(localeOfLanguage(v), variant, false)]),
  }),
  PostBySlug: (v, variant) => {
    if (variant === "empty") return { post: null };
    const locale = ["en", "ar"].find((l) => uris(l).postSlug === v?.id);
    return { post: locale ? post(locale, variant, true) : null };
  },
  CompanyProfile: (_v, variant) => companyProfile(variant),
  SiteSettings: (_v, variant) => siteSettings(variant),
  DefaultSocialImage: (_v, variant) => defaultSocialImage(variant),
  LegalPageByUri: legalPage,
  NavigationMenu: (v, variant) => menuItems(String(v?.location ?? ""), variant),
  Insights: insightsList,
  InsightByUri: insightByUri,
  InsightTypes: (_v, variant) => ({
    insightTypes: { nodes: termNodes(INSIGHT_TYPES, rowsOfType, variant) },
  }),
  InsightTopics: (_v, variant) => ({
    insightTopics: { nodes: termNodes(INSIGHT_TOPICS, rowsOfTopic, variant) },
  }),
  InsightTypeInsights: (v, variant) =>
    termListing("insightType", INSIGHT_TYPES, rowsOfType, v, variant),
  InsightTopicInsights: (v, variant) =>
    termListing("insightTopic", INSIGHT_TOPICS, rowsOfTopic, v, variant),
};

/** Operations whose data depends on the Insights-only scenarios. */
const INSIGHT_OPERATIONS = new Set([
  "Insights",
  "InsightByUri",
  "InsightTypes",
  "InsightTopics",
  "InsightTypeInsights",
  "InsightTopicInsights",
]);

export const KNOWN_OPERATIONS = Object.keys(OPERATIONS);

/**
 * Emulates WPGraphQL's `orderby: { field: MENU_ORDER, order: ASC }` for the Solutions and
 * Industries lists (the stub cannot execute a query): when the document asks for it, the
 * nodes are returned by `menuOrder` ascending (null counts as 0), ties keeping stored order.
 * A query that does not ask for it is served in stored order, like the CMS.
 */
export function applyMenuOrder(query, data) {
  if (!data || !/field:\s*MENU_ORDER/.test(String(query ?? ""))) return data;
  const sorted = { ...data };
  for (const root of ["solutions", "industries"]) {
    const nodes = data[root]?.nodes;
    if (!Array.isArray(nodes)) continue;
    sorted[root] = {
      ...data[root],
      nodes: nodes
        .map((node, i) => ({ node, i }))
        .sort((a, b) => (a.node.menuOrder ?? 0) - (b.node.menuOrder ?? 0) || a.i - b.i)
        .map((x) => x.node),
    };
  }
  return sorted;
}

export function resolve(operation, variables, variant = "full") {
  const build = OPERATIONS[operation];
  if (!build) return undefined;
  // Every other operation sees the scenario as plain `full` data.
  const effective =
    (isInsightScenario(variant) && !INSIGHT_OPERATIONS.has(operation)) ||
    (variant === MANY_CLIENTS && operation !== "Clients") ||
    (variant === NO_PARTNERS && operation !== "Clients") ||
    (variant === MANY_INDUSTRIES && operation !== "Industries") ||
    (variant === MANY_SOLUTIONS && operation !== "Solutions") ||
    (variant === SHUFFLED_ORDER && operation !== "Solutions" && operation !== "Industries")
      ? "full"
      : variant;
  return build(variables ?? {}, effective);
}
