import { describe, expect, it, vi } from "vitest";
import {
  getIndustriesPageData,
  industriesHeadline,
  toDiffer,
  resolveIndustryHref,
  slugFromUri,
  toCta,
  toSectors,
  usableIndustries,
} from "@/lib/industries";
import type { getHubs, getIndustries } from "@/lib/wp/api";
import type { IndustryListItem } from "@/lib/wp/types";

const CMS = "https://cms.infoline.om";

/** Shapes copied from the live CMS (read-only query, 2026-11-11). */
const EN_LIVE: IndustryListItem = {
  databaseId: 9603,
  menuOrder: 10,
  headline: "High-volume service needs an operating model that holds under pressure",
  icon: { src: `${CMS}/wp-content/uploads/2026/11/telecom-icon.png`, alt: "" },
  title: "Banking Insurance & Fintech",
  uri: "/industry/banking-insurance-fintech/",
  intro: "Quality as a Service, training, business intelligence.",
  image: { src: `${CMS}/wp-content/uploads/2026/09/download.png`, alt: "" },
  featuredImage: { src: `${CMS}/wp-content/uploads/2026/09/Rectangle-109-2.png`, alt: "" },
  cta: { label: "Discuss Financial Services CX", url: `${CMS}/industry/banking-insurance-fintech/` },
  procurementTitles: ["Data privacy", "Regulated processes", "Clear escalation"],
};
const AR_LIVE: IndustryListItem = {
  databaseId: 9657,
  menuOrder: null,
  headline: null,
  icon: null,
  title: "الرعاية الصحية",
  uri: "/ar/industry/healthcare-2/",
  intro: "عمليات التواصل في الرعاية الصحية.",
  image: { src: `${CMS}/wp-content/uploads/2026/09/images.png`, alt: "" },
  featuredImage: null,
  cta: { label: "تحدث مع خبير", url: `${CMS}/` },
  procurementTitles: ["a", "b", "c"],
};

const item = (over: Partial<IndustryListItem> = {}): IndustryListItem => ({ ...EN_LIVE, ...over });

describe("toSectors: mapping and ordering", () => {
  it("maps verified fields into the card and keeps CMS order", () => {
    const [a, b] = toSectors([EN_LIVE, item({ databaseId: 2, title: "Second", uri: "/industry/second/" })], CMS);
    expect(a).toMatchObject({
      id: "banking-insurance-fintech",
      number: "01",
      title: "Banking Insurance & Fintech",
      summary: "Quality as a Service, training, business intelligence.",
      tags: ["Data privacy", "Regulated processes", "Clear escalation"],
    });
    expect(b.number).toBe("02");
    expect(b.id).toBe("second");
  });

  it("uses the featured photo (not the small hero placeholder) and falls back to the record's own hero image", () => {
    expect(toSectors([EN_LIVE], CMS)[0].image).toEqual({ src: EN_LIVE.featuredImage!.src, alt: EN_LIVE.title });
    expect(toSectors([AR_LIVE], CMS)[0].image).toEqual({ src: AR_LIVE.image!.src, alt: AR_LIVE.title });
  });

  it("uses media alt text when the CMS has it", () => {
    const [s] = toSectors([item({ featuredImage: { src: "/p.png", alt: "  Towers at dusk " } })], CMS);
    expect(s.image).toEqual({ src: "/p.png", alt: "Towers at dusk" });
  });

  it("supports any record count", () => {
    const many = Array.from({ length: 13 }, (_, i) => item({ databaseId: i + 1, title: `T${i}`, uri: `/industry/t${i}/` }));
    const sectors = toSectors(many, CMS);
    expect(sectors).toHaveLength(13);
    expect(sectors[12].number).toBe("13");
    expect(new Set(sectors.map((s) => s.id)).size).toBe(13);
  });

  it("decodes Arabic slugs and keeps anchor ids unique", () => {
    expect(slugFromUri("/ar/industry/%D8%A7%D9%84%D8%B5%D8%AD%D8%A9/")).toBe("الصحة");
    expect(slugFromUri("/ar/industry/%E0%A4%A/")).toBe("%E0%A4%A"); // malformed escape: kept as is
    const sectors = toSectors([item({ uri: "/a/same/" }), item({ databaseId: 77, uri: "/b/same/" })], CMS);
    expect(sectors.map((s) => s.id)).toEqual(["same", "same-77"]);
  });
});

describe("toSectors: missing and placeholder fields", () => {
  it("omits unset parts instead of inventing them", () => {
    const [s] = toSectors(
      [item({ intro: null, image: null, featuredImage: null, cta: { label: null, url: null }, procurementTitles: [] })],
      CMS,
    );
    expect(s).toMatchObject({ summary: null, tags: [], image: null, cta: null });
    expect(s.title).toBe(EN_LIVE.title);
  });

  it("treats bracketed placeholders, blanks and duplicate tags as empty", () => {
    const [s] = toSectors(
      [item({ intro: "[SUMMARY]", procurementTitles: ["Real", "  ", "", "[TAG]", "Real", "Other"], cta: { label: "[LABEL]", url: "/contact" } })],
      CMS,
    );
    expect(s.summary).toBeNull();
    expect(s.tags).toEqual(["Real", "Other"]);
    expect(s.cta).toBeNull();
  });

  it("drops records without a title and collapses duplicate URIs", () => {
    expect(usableIndustries([item({ title: "  " }), EN_LIVE, EN_LIVE, AR_LIVE])).toHaveLength(2);
  });
});

describe("invalid images and links", () => {
  it.each(["javascript:alert(1)", "data:image/png;base64,AAAA", "//evil.test/x.png", "relative/x.png", ""])(
    "rejects image %j",
    (src) => {
      const [s] = toSectors([item({ featuredImage: { src, alt: "" }, image: null })], CMS);
      expect(s.image).toBeNull();
    },
  );

  it("falls through an invalid featured image to a valid hero image", () => {
    const [s] = toSectors([item({ featuredImage: { src: "javascript:x", alt: "" } })], CMS);
    expect(s.image?.src).toBe(EN_LIVE.image!.src);
  });

  it.each([
    ["/contact", "/contact"],
    ["/ar/contact", "/contact"],
    ["https://example.com/page", "https://example.com/page"],
    [`${CMS}/industry/banking-insurance-fintech/`, null], // the CMS host is not a public page
    [`${CMS}/`, null],
    ["javascript:alert(1)", null],
    ["//evil.test", null],
    ["not a url", null],
    ["", null],
    [null, null],
  ])("CTA destination %j -> %j", (raw, expected) => {
    expect(resolveIndustryHref(raw, CMS)).toBe(expected);
  });

  it("without a configured CMS origin only unsafe schemes are refused", () => {
    expect(resolveIndustryHref(`${CMS}/x/`, null)).toBe(`${CMS}/x/`);
    expect(resolveIndustryHref("javascript:x", null)).toBeNull();
  });

  it("a button needs both label and destination", () => {
    expect(toSectors([item({ cta: { label: "Go", url: "/contact" } })], CMS)[0].cta).toEqual({ label: "Go", href: "/contact" });
    expect(toSectors([item({ cta: { label: "Go", url: "javascript:x" } })], CMS)[0].cta).toBeNull();
    expect(toSectors([item({ cta: { label: null, url: "/contact" } })], CMS)[0].cta).toBeNull();
  });
});

type HubValue = Awaited<ReturnType<typeof getHubs>>["industries"];
const hubValue = (over: Partial<HubValue> = {}): HubValue => ({
  heading: "",
  intro: "",
  ctaHeading: null,
  description: null,
  label: null,
  url: null,
  headingLead: null,
  headingAccent: null,
  differ: { heading: null, description: null, items: [] },
  faq: { heading: null, items: [] },
  ...over,
});

describe("hub band", () => {
  const hub = (over = {}) => ({ ...hubValue(), heading: "H", intro: "I", ctaHeading: "Talk", description: "D", label: "Go", url: "/contact", ...over });
  it("maps heading, description and button", () => {
    expect(toCta(hub(), CMS)).toEqual({ heading: "Talk", description: "D", button: { label: "Go", href: "/contact" } });
  });
  it("is omitted without a heading; the button without label or valid url", () => {
    expect(toCta(hub({ ctaHeading: null }), CMS)).toBeNull();
    expect(toCta(null, CMS)).toBeNull();
    expect(toCta(hub({ label: null }), CMS)?.button).toBeNull();
    expect(toCta(hub({ url: `${CMS}/` }), CMS)?.button).toBeNull();
  });
});

describe("getIndustriesPageData", () => {
  type Hub = Awaited<ReturnType<typeof getHubs>>["industries"];
  const hubs = (value: Hub) =>
    vi.fn(async () => ({ industries: value }) as Awaited<ReturnType<typeof getHubs>>) as unknown as typeof getHubs;
  const list = (items: IndustryListItem[]) =>
    vi.fn(async () => ({ items, nextPage: null })) as unknown as typeof getIndustries;
  const failing = <T,>() =>
    vi.fn(async () => {
      throw new Error("cms down");
    }) as unknown as T;
  const fullHub: Hub = hubValue({ heading: "Sectors", intro: "Hub intro", ctaHeading: "Talk" });

  it("cms: sectors plus hub heading and intro", async () => {
    const data = await getIndustriesPageData("en", { industries: list([EN_LIVE]), hubs: hubs(fullHub) });
    expect(data).toMatchObject({ status: "cms", intro: "Hub intro", heading: "Sectors" });
    expect(data.sectors).toHaveLength(1);
  });

  it("asks the CMS for the requested locale only", async () => {
    const industries = list([AR_LIVE]);
    const h = hubs(fullHub);
    await getIndustriesPageData("ar", { industries, hubs: h });
    expect(industries).toHaveBeenCalledWith("ar");
    expect(h).toHaveBeenCalledWith("ar");
  });

  it("empty: no records means no sectors and no static fallback", async () => {
    const data = await getIndustriesPageData("ar", { industries: list([]), hubs: hubs({ ...fullHub, heading: "", intro: "" }) });
    expect(data).toMatchObject({ status: "empty", sectors: [], intro: null, heading: null });
  });

  it("error: an industries failure is reported and the hub still maps", async () => {
    const data = await getIndustriesPageData("en", { industries: failing<typeof getIndustries>(), hubs: hubs(fullHub) });
    expect(data).toMatchObject({ status: "error", sectors: [], intro: "Hub intro" });
  });

  it("a hub failure never hides the industries", async () => {
    const data = await getIndustriesPageData("en", { industries: list([EN_LIVE]), hubs: failing<typeof getHubs>() });
    expect(data).toMatchObject({ status: "cms", intro: null, heading: null, cta: null });
    expect(data.sectors).toHaveLength(1);
  });

  it("both failing still resolves", async () => {
    const data = await getIndustriesPageData("en", {
      industries: failing<typeof getIndustries>(),
      hubs: failing<typeof getHubs>(),
    });
    expect(data).toMatchObject({ status: "error", sectors: [], intro: null, heading: null, cta: null });
  });
});

describe("new Backend fields (2026-11-15)", () => {
  it("maps the card headline and the sector icon from their own fields", () => {
    const [s] = toSectors([EN_LIVE], CMS);
    expect(s.headline).toBe("High-volume service needs an operating model that holds under pressure");
    expect(s.icon).toBe(EN_LIVE.icon!.src);
  });

  it("an empty headline or icon stays empty: no static restore and no proofPoint stand-in", () => {
    const [s] = toSectors([item({ headline: "  ", icon: null })], CMS);
    expect(s).toMatchObject({ headline: null, icon: null });
    expect(toSectors([item({ headline: "[HEADLINE]" })], CMS)[0].headline).toBeNull();
  });

  it("rejects unsafe icon URLs", () => {
    expect(toSectors([item({ icon: { src: "javascript:alert(1)", alt: "" } })], CMS)[0].icon).toBeNull();
    expect(toSectors([item({ icon: { src: "//evil.example/i.svg", alt: "" } })], CMS)[0].icon).toBeNull();
  });

  it("keeps the served (menu_order) order, numbers and anchors by that position, any record count", () => {
    const items = [30, 10, 20].map((menuOrder, i) => item({ databaseId: i + 1, title: `I${menuOrder}`, uri: `/industry/i${i}/`, menuOrder }));
    expect(toSectors(items, CMS).map((s) => [s.number, s.id, s.title])).toEqual([["01", "i0", "I30"], ["02", "i1", "I10"], ["03", "i2", "I20"]]);
    expect(toSectors(Array.from({ length: 9 }, (_, i) => item({ databaseId: i + 1, uri: `/industry/n${i}/` })), CMS)).toHaveLength(9);
  });
});

describe("Industries hub groups", () => {
  const withDiffer = (over: Partial<HubValue["differ"]> = {}) => hubValue({ differ: { heading: "H", description: "D", items: [{ title: "T", description: "TD" }], ...over } });

  it("differ: heading, description and complete items; incomplete items are dropped", () => {
    expect(toDiffer(withDiffer())).toEqual({ heading: "H", description: "D", items: [{ title: "T", description: "TD" }] });
    expect(toDiffer(withDiffer({ items: [{ title: "T", description: "" }, { title: "", description: "x" }] }))?.items).toEqual([]);
  });

  it("differ is omitted only when every part is empty; any single part keeps the block", () => {
    expect(toDiffer(hubValue())).toBeNull();
    expect(toDiffer(null)).toBeNull();
    expect(toDiffer(withDiffer({ heading: null, description: null, items: [] }))).toBeNull();
    expect(toDiffer(withDiffer({ heading: null, items: [] }))).toMatchObject({ description: "D" });
    expect(toDiffer(withDiffer({ heading: "[HEADING]", description: null, items: [] }))).toBeNull();
  });

  it("page data carries the lead/accent heading, differ and FAQ", async () => {
    const hub = hubValue({
      headingLead: "Lead",
      headingAccent: "Accent",
      differ: { heading: "H", description: null, items: [] },
      faq: { heading: "FAQ", items: [{ question: "Q", answer: "A" }] },
    });
    const data = await getIndustriesPageData("en", {
      industries: vi.fn(async () => ({ items: [EN_LIVE], nextPage: null })) as unknown as typeof getIndustries,
      hubs: vi.fn(async () => ({ industries: hub }) as Awaited<ReturnType<typeof getHubs>>) as unknown as typeof getHubs,
    });
    expect(data).toMatchObject({ headingLead: "Lead", headingAccent: "Accent", faq: { heading: "FAQ", items: [{ question: "Q", answer: "A" }] } });
    expect(data.differ).toEqual({ heading: "H", description: null, items: [] });
    expect(industriesHeadline(data)).toBe("Lead Accent");
  });

  it("the lead and the accent are independent, and absent without a value (no static headline)", async () => {
    expect(industriesHeadline({ headingLead: null, headingAccent: "Accent" })).toBe("Accent");
    expect(industriesHeadline({ headingLead: null, headingAccent: null })).toBeNull();
    const data = await getIndustriesPageData("en", {
      industries: vi.fn(async () => ({ items: [EN_LIVE], nextPage: null })) as unknown as typeof getIndustries,
      hubs: vi.fn(async () => ({ industries: hubValue() }) as Awaited<ReturnType<typeof getHubs>>) as unknown as typeof getHubs,
    });
    expect(data).toMatchObject({ headingLead: null, headingAccent: null, differ: null, faq: null });
  });

  it("FAQ rows missing a question or an answer never reach the page", async () => {
    const hub = hubValue({ faq: { heading: "FAQ", items: [{ question: "Q", answer: "" }, { question: "[Q]", answer: "A" }] } });
    const data = await getIndustriesPageData("en", {
      industries: vi.fn(async () => ({ items: [], nextPage: null })) as unknown as typeof getIndustries,
      hubs: vi.fn(async () => ({ industries: hub }) as Awaited<ReturnType<typeof getHubs>>) as unknown as typeof getHubs,
    });
    expect(data.faq).toBeNull();
  });

  it("a CMS failure leaves the new sections empty instead of throwing", async () => {
    const data = await getIndustriesPageData("en", {
      industries: vi.fn(async () => ({ items: [EN_LIVE], nextPage: null })) as unknown as typeof getIndustries,
      hubs: vi.fn(async () => {
        throw new Error("down");
      }) as unknown as typeof getHubs,
    });
    expect(data).toMatchObject({ status: "cms", headingLead: null, differ: null, faq: null });
  });
});
