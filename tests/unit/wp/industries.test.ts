import { describe, expect, it, vi } from "vitest";
import {
  getIndustriesPageData,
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

describe("hub band", () => {
  const hub = (over = {}) => ({ heading: "H", intro: "I", ctaHeading: "Talk", description: "D", label: "Go", url: "/contact", ...over });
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
  const fullHub: Hub = { heading: "Sectors", intro: "Hub intro", ctaHeading: "Talk", description: null, label: null, url: null };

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
