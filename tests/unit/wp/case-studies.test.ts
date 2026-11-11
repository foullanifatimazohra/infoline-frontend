import { describe, expect, it, vi } from "vitest";
import {
  cleanText,
  getCaseStudiesPageData,
  resolveCtaHref,
  toChapters,
  toCta,
  toHeroMovement,
} from "@/lib/case-studies";
import { normalizeCaseStudy } from "@/lib/wp/normalize";
import type { CaseStudy } from "@/lib/wp/types";
import type { getCaseStudies, getHubs } from "@/lib/wp/api";

/**
 * Two records copied verbatim from the live CMS (read-only query, 2026-11-11):
 * an English one with unfilled placeholders, a multi-line approach, a
 * before/after pair that is null, and an all-null result row; and an Arabic one
 * whose every field is a bracketed template.
 */
const LIVE_EN = {
  title: "A score that had not moved in quarters, up seven points in six months",
  uri: "/case_studies/a-score-that-had-not-moved-in-quarters-up-seven-points-in-six-months/",
  industrySectors: { nodes: [{ name: "Energy & Utilities", slug: "energy-utilities" }] },
  caseStudyCoreContent: {
    featuredResult: "[RESULT: -00%]",
    resultMetric: "average handle time",
    clientName: "The largest telecom operator in Oman, digital non-voice channel",
    engagementLength: "[00 months]",
    scale: "90-105 headcount.",
    heroMetrics: [{ metric: "[-00%]", measure: "average handle time" }],
    heroImage: null,
    challenge: "Voice of Customer was 81.8%, below an 85% contracted target.",
    approach:
      "People Weekly coaching tied to individual scorecards.\r\nProcess Remove repeat-contact drivers at source.\r\nTechnology Improve routing and knowledge.",
    results: [
      { measure: "Points of First Contact Resolution, 74% to 77%", before: "74%", after: "71%" },
      { measure: "Months sustained above the 85% target", before: null, after: "85%" },
      { measure: null, before: "", after: "" },
    ],
    clientQuote: null,
    quoteName: null,
    quoteTitle: "[JOB TITLE]",
    quoteOrganisation: "[ORGANISATION]",
    ctaHeading: "Tell us the operation you want to fix.",
    ctaDescription: "We respond within 1 business day.",
    ctaLabel: "Talk to an Expert",
    ctaUrl: "https://cms.infoline.om/",
    relatedServices: { nodes: [{ title: "Digital Non-Voice CX", uri: "/services/digital-non-voice-cx/" }] },
  },
};

const LIVE_AR = {
  title: "تقليل متوسط وقت التعامل لشركة خدمات وطنية",
  uri: "/ar/case_studies/cutting-average-handle-time-for-a-national-utility-2/",
  industrySectors: { nodes: [] },
  caseStudyCoreContent: {
    featuredResult: "[النتيجة: -00٪]",
    resultMetric: "متوسط وقت التعامل",
    clientName: "[اسم العميل]",
    engagementLength: "[00 شهر]",
    scale: "[0,000 مقعد]",
    heroMetrics: [{ metric: "[-00%]", measure: "متوسط وقت التعامل" }],
    heroImage: null,
    challenge: "A high share of incoming enquiries were repeat questions.",
    approach: "We mapped the top intents.",
    results: [{ measure: "Enquiries deflected", before: "[00%]", after: "[00%]" }],
    clientQuote: "[CLIENT QUOTE]",
    quoteName: "[NAME]",
    quoteTitle: "[JOB TITLE]",
    quoteOrganisation: "[ORGANISATION]",
    ctaHeading: "Tell us the operation you want to fix.",
    ctaDescription: "We respond within 1 business day.",
    ctaLabel: "Talk to an Expert",
    ctaUrl: "/contact/",
    relatedServices: null,
  },
};

const live = (raw: typeof LIVE_EN | typeof LIVE_AR) => normalizeCaseStudy(raw as never)!;

/** A fully filled, contract-valid case study. */
const full = (over: Partial<CaseStudy> = {}): CaseStudy => ({
  title: "Stabilising a 200-seat operation",
  uri: "/case-studies/stabilising/",
  industrySectors: [],
  featuredResult: "-32%",
  resultMetric: "Handle time",
  clientName: "Example Ministry",
  engagementLength: "18 months",
  scale: "200 seats",
  heroMetrics: [],
  image: null,
  challenge: "Peaks overwhelmed the team.",
  approach: "Re-baselined staffing.",
  results: [{ measure: "Handle time", before: "9m", after: "6m" }],
  quote: { text: "They gave us our evenings back.", name: "A. Example", title: "Director", organisation: "Example Ministry" },
  cta: { heading: null, description: null, label: null, url: null },
  relatedServices: [{ title: "Contact Centre", uri: "/services/contact-centre/" }],
  ...over,
});

describe("cleanText", () => {
  it("treats whole-value bracketed templates as empty, in English and Arabic", () => {
    for (const v of ["[RESULT: 00%]", "[CLIENT NAME]", "[النتيجة: -00٪]", " [00%] ", "[JOB TITLE]"]) {
      expect(cleanText(v)).toBeNull();
    }
  });
  it("keeps real content, including text that merely contains brackets", () => {
    expect(cleanText("  Real text ")).toBe("Real text");
    expect(cleanText("Up [sic] 7 points")).toBe("Up [sic] 7 points");
    expect(cleanText("[a] and [b]")).toBe("[a] and [b]");
  });
  it("treats null, blank and nbsp-only as empty", () => {
    expect(cleanText(null)).toBeNull();
    expect(cleanText("   ")).toBeNull();
    expect(cleanText(" ")).toBeNull();
  });
});

describe("toChapters — real CMS response mapping", () => {
  it("maps the live English record: placeholders dropped, real fields kept", () => {
    const [c] = toChapters([live(LIVE_EN)]);
    expect(c).toEqual({
      number: "01",
      title: "A score that had not moved in quarters, up seven points in six months",
      serviceLine: "Digital Non-Voice CX",
      client: "The largest telecom operator in Oman, digital non-voice channel",
      scale: "90-105 headcount.",
      challenge: "Voice of Customer was 81.8%, below an 85% contracted target.",
      // One paragraph per CMS line; \r\n is normalised.
      approach: [
        "People Weekly coaching tied to individual scorecards.",
        "Process Remove repeat-contact drivers at source.",
        "Technology Improve routing and knowledge.",
      ],
      // The all-null result row never reaches the page; `after` is the headline number.
      results: [
        { value: "71%", text: "Points of First Contact Resolution, 74% to 77%" },
        { value: "85%", text: "Months sustained above the 85% target" },
      ],
      // No quote text -> no quote block, even though placeholder attribution fields exist.
      quote: null,
    });
  });

  it("maps the live Arabic record: every bracketed template is empty, real text stays", () => {
    const [c] = toChapters([live(LIVE_AR)]);
    expect(c).toMatchObject({ client: null, scale: null, serviceLine: null, quote: null, results: [] });
    expect(c.title).toBe("تقليل متوسط وقت التعامل لشركة خدمات وطنية");
    expect(c.challenge).toBe("A high share of incoming enquiries were repeat questions.");
  });

  it("numbers chapters in CMS order and collapses duplicate URIs and untitled records", () => {
    const out = toChapters([
      full({ title: "One", uri: "/a/" }),
      full({ title: "  ", uri: "/b/" }),
      full({ title: "Two", uri: "/c/" }),
      full({ title: "Two again", uri: "/c/" }),
    ]);
    expect(out.map((c) => [c.number, c.title])).toEqual([["01", "One"], ["02", "Two"]]);
  });

  it("builds quote attribution from the non-empty parts only", () => {
    const [a] = toChapters([full()]);
    expect(a.quote).toEqual({ text: "They gave us our evenings back.", attribution: "A. Example, Director, Example Ministry" });
    const [b] = toChapters([full({ quote: { text: "Quote", name: null, title: "[JOB TITLE]", organisation: null } })]);
    expect(b.quote).toEqual({ text: "Quote", attribution: null });
  });

  it("drops results without both a number and a description", () => {
    const [c] = toChapters([
      full({
        results: [
          { measure: "Only text", before: "", after: "" },
          { measure: "", before: "", after: "9" },
          { measure: "Both", before: "", after: "9" },
        ],
      }),
    ]);
    expect(c.results).toEqual([{ value: "9", text: "Both" }]);
  });
});

describe("toHeroMovement", () => {
  it("uses featured result + metric + service line, skips placeholders, caps at three", () => {
    const items = [
      full({ featuredResult: "[RESULT: 00%]" }),
      full({ featuredResult: "+7.0", resultMetric: "Voice of Customer" }),
      full({ featuredResult: "+26", resultMetric: "Service level", relatedServices: [] }),
      full({ featuredResult: "6", resultMetric: "Channels" }),
      full({ featuredResult: "9", resultMetric: "Fourth is cut" }),
    ];
    expect(toHeroMovement(items)).toEqual([
      { value: "+7.0", title: "Voice of Customer", subtitle: "Contact Centre" },
      { value: "+26", title: "Service level", subtitle: null },
      { value: "6", title: "Channels", subtitle: "Contact Centre" },
    ]);
  });
  it("needs both a value and a title", () => {
    expect(toHeroMovement([full({ resultMetric: null }), full({ featuredResult: null })])).toEqual([]);
  });
});

describe("CTA destination safety", () => {
  it.each([
    ["/contact", "/contact"],
    ["/ar/contact/", "/contact/"], // the router adds the locale; never /ar/ar
    ["https://example.com/x", "https://example.com/x"],
    ["mailto:a@b.om", "mailto:a@b.om"],
    ["#form", "#form"],
  ])("accepts %s", (raw, href) => expect(resolveCtaHref(raw)).toBe(href));

  it.each(["javascript:alert(1)", "//evil.com", "data:text/html,x", "contact", "", "   ", null, undefined])(
    "rejects %s",
    (raw) => expect(resolveCtaHref(raw as never)).toBeNull(),
  );

  const hub: NonNullable<Parameters<typeof toCta>[0]> = { heading: "H", intro: "I", ctaHeading: "Talk", description: "Desc", label: "Go", url: "/contact" };
  it("builds the band with its button", () => {
    expect(toCta(hub)).toEqual({ heading: "Talk", description: "Desc", button: { label: "Go", href: "/contact" } });
  });
  it("omits the button without a label or with an invalid link, and the band without a heading", () => {
    expect(toCta({ ...hub, label: null })?.button).toBeNull();
    expect(toCta({ ...hub, url: "javascript:void(0)" })?.button).toBeNull();
    expect(toCta({ ...hub, ctaHeading: null })).toBeNull();
    expect(toCta(null)).toBeNull();
  });
});

describe("getCaseStudiesPageData", () => {
  const hubs = (caseStudies: Partial<Awaited<ReturnType<typeof getHubs>>["caseStudies"]> = {}) =>
    vi.fn(async () => ({
      caseStudies: { heading: "", intro: "", ctaHeading: null, description: null, label: null, url: null, ...caseStudies },
    })) as unknown as typeof getHubs;
  const list = (items: CaseStudy[]) =>
    vi.fn(async () => ({ items, nextPage: null })) as unknown as typeof getCaseStudies;

  it("passes the locale to both requests", async () => {
    const cs = list([full()]);
    const h = hubs();
    await getCaseStudiesPageData("ar", { caseStudies: cs, hubs: h });
    expect(cs).toHaveBeenCalledWith("ar");
    expect(h).toHaveBeenCalledWith("ar");
  });

  it("cms: chapters + movement + hub intro and CTA", async () => {
    const data = await getCaseStudiesPageData("en", {
      caseStudies: list([full()]),
      hubs: hubs({ intro: "Proof.", ctaHeading: "Talk", label: "Go", url: "/contact" }),
    });
    expect(data.status).toBe("cms");
    expect(data.chapters).toHaveLength(1);
    expect(data.movement).toHaveLength(1);
    expect(data.intro).toBe("Proof.");
    expect(data.cta?.button).toEqual({ label: "Go", href: "/contact" });
  });

  it("empty: the CMS answered with no usable case study (a valid state, not an error)", async () => {
    expect((await getCaseStudiesPageData("ar", { caseStudies: list([]), hubs: hubs() })).status).toBe("empty");
    expect(
      (await getCaseStudiesPageData("en", { caseStudies: list([full({ title: " " })]), hubs: hubs() })).status,
    ).toBe("empty");
  });

  it("error: a failed case-study request is reported, never an empty-looking success", async () => {
    const failing = vi.fn(async () => {
      throw new Error("boom");
    }) as unknown as typeof getCaseStudies;
    const data = await getCaseStudiesPageData("en", { caseStudies: failing, hubs: hubs({ intro: "Hub still works" }) });
    expect(data).toMatchObject({ status: "error", chapters: [], movement: [], intro: "Hub still works" });
  });

  it("a failed Hub request does not hide case studies", async () => {
    const failing = vi.fn(async () => {
      throw new Error("hub down");
    }) as unknown as typeof getHubs;
    const data = await getCaseStudiesPageData("en", { caseStudies: list([full()]), hubs: failing });
    expect(data).toMatchObject({ status: "cms", intro: null, cta: null });
    expect(data.chapters).toHaveLength(1);
  });

  it("an Arabic request never receives English records (missing translation = fewer records)", async () => {
    // The language filter is applied by the CMS query; the mapper adds nothing of its own.
    const data = await getCaseStudiesPageData("ar", { caseStudies: list([]), hubs: hubs() });
    expect(data.chapters).toEqual([]);
  });
});
