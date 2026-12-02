import { describe, expect, it } from "vitest";
import sharp from "sharp";
import {
  APPROVED_SECTOR_ORDER,
  getIndustriesPageData,
  sectorPhoto,
  toSectors,
  usableIndustries,
  withFigmaSectorCopy,
  type SectorCard,
} from "@/lib/industries";
import { isKnownTestSectorRecord } from "@/lib/cms-placeholders";
import type { getHubs, getIndustries } from "@/lib/wp/api";
import type { IndustryListItem } from "@/lib/wp/types";

const CMS = "https://cms.infoline.om";
const up = (f: string) => ({ src: `${CMS}/wp-content/uploads/2026/09/${f}`, alt: "" });

/** The seven live English records (read-only query, 2026-12-02): menu_order is null on all. */
const rec = (databaseId: number, title: string, slug: string, over: Partial<IndustryListItem> = {}): IndustryListItem => ({
  databaseId,
  menuOrder: null,
  headline: null,
  icon: null,
  title,
  uri: `/industry/${slug}/`,
  intro: null,
  image: up("download.png"),
  featuredImage: up("Rectangle-109.png"),
  cta: { label: null, url: `${CMS}/` },
  procurementTitles: [],
  ...over,
});

const TEST_COPY = rec(10020, "Banking Insurance & Fintech 2", "banking-insurance-fintech-2", {
  featuredImage: up("Rectangle-109-2.png"),
  intro: "Quality as a Service, training, business intelligence, workforce management, omnichannel CX and technology services.",
});
const LIVE: IndustryListItem[] = [
  TEST_COPY, // served first (newest first, no menu_order)
  rec(9696, "Real Estate, Commercial & Consumer", "real-estate-commercial-consumer", { featuredImage: up("Rectangle-109-4.png") }),
  rec(9693, "Logistics, Transport & Tourism", "logistics-transport-tourism", {
    featuredImage: up("Rectangle-109-4.png"),
    intro: "CX operations, workforce management, training, omnichannel technology, quality and business intelligence.",
  }),
  rec(9690, "Utilities, Energy & Environment", "utilities-energy-environment", { featuredImage: up("Rectangle-109-3.png") }),
  rec(9603, "Banking Insurance & Fintech", "banking-insurance-fintech", { featuredImage: up("Rectangle-109-2.png") }),
  rec(9602, "Telecom & Technology", "telecom-technology", {
    featuredImage: up("Rectangle-109.png"),
    procurementTitles: ["24/7 coverage", "Channel migration", "First-contact resolution", "Scale without losing discipline", "High contact volumes"],
  }),
  rec(9601, "Government & Public Services", "government-public-services", { featuredImage: up("Rectangle-109-1.png") }),
];

const industries = (items: IndustryListItem[]) => (async () => ({ items, nextPage: null })) as unknown as typeof getIndustries;
const hubs = (async () => {
  throw new Error("hub down");
}) as unknown as typeof getHubs;
const page = (items: IndustryListItem[]) => getIndustriesPageData("en", { industries: industries(items), hubs });

const FIGMA_TITLES = [
  "Telecom & Technology",
  "Government & Public Services",
  "Banking, Insurance & Fintech",
  "Utilities, Energy & Environment",
  "Logistics, Transport & Tourism, Aviation",
  "Real Estate, Commercial & Consumer",
];

describe("Industries inventory (VIS-13 / VIS-14): the six Figma sectors", () => {
  it("renders exactly the six sectors, in Figma order, numbered 01-06, with the Figma titles", async () => {
    const { sectors } = await page(LIVE);
    expect(sectors.map((s) => s.title)).toEqual(FIGMA_TITLES);
    expect(sectors.map((s) => s.number)).toEqual(["01", "02", "03", "04", "05", "06"]);
    expect(sectors.map((s) => s.id)).toEqual([...APPROVED_SECTOR_ORDER]);
    expect(sectors.some((s) => s.id.includes("fintech-2"))).toBe(false);
  });

  it("the Hero list and the cards read the same resolved inventory (one resolver, no duplicate logic)", async () => {
    // Both components receive data.sectors; Home goes through toSectors and gets the same exclusion.
    const data = await page(LIVE);
    expect(toSectors(LIVE).some((s) => s.id === "banking-insurance-fintech-2")).toBe(false);
    expect(toSectors(LIVE)).toHaveLength(6);
    expect(data.sectors).toHaveLength(6);
  });
});

describe("the temporary test-record exclusion is exact", () => {
  it("matches only record 10020 with its URI and title", () => {
    expect(isKnownTestSectorRecord(TEST_COPY)).toBe(true);
    expect(isKnownTestSectorRecord({ ...TEST_COPY, databaseId: 10021 })).toBe(false);
    expect(isKnownTestSectorRecord({ ...TEST_COPY, uri: "/industry/banking-insurance-fintech-3/" })).toBe(false);
    expect(isKnownTestSectorRecord({ ...TEST_COPY, title: "Banking Insurance & Fintech 2 (edited)" })).toBe(false);
    expect(isKnownTestSectorRecord({ ...TEST_COPY, databaseId: undefined })).toBe(false);
  });

  it("keeps legitimate future records: similar names, numbered series, any count", () => {
    const future = [
      rec(20001, "Banking Insurance & Fintech 2", "banking-insurance-fintech-2"),
      rec(20002, "Healthcare 2", "healthcare-2"),
      rec(20003, "Education", "education"),
      ...Array.from({ length: 9 }, (_, i) => rec(30000 + i, `Sector ${i + 1}`, `sector-${i + 1}`)),
    ];
    expect(usableIndustries([TEST_COPY, ...future])).toHaveLength(future.length);
    expect(usableIndustries(future)).toHaveLength(future.length);
  });

  it("the workaround disappears by itself when the CMS record is unpublished", async () => {
    const { sectors } = await page(LIVE.filter((r) => r.databaseId !== 10020));
    expect(sectors.map((s) => s.title)).toEqual(FIGMA_TITLES);
  });
});

describe("Figma copy corrections apply only to the exact stale CMS values", () => {
  const card = (over: Partial<SectorCard>): SectorCard => ({
    id: "x",
    number: "01",
    title: "t",
    headline: null,
    icon: null,
    summary: null,
    tags: [],
    image: null,
    cta: null,
    ...over,
  });

  it("titles: a later CMS edit of the title is kept", () => {
    expect(withFigmaSectorCopy(card({ id: "banking-insurance-fintech", title: "Banking & Insurance" })).title).toBe("Banking & Insurance");
    expect(withFigmaSectorCopy(card({ id: "banking-insurance-fintech", title: "Banking Insurance & Fintech" })).title).toBe("Banking, Insurance & Fintech");
    expect(withFigmaSectorCopy(card({ id: "telecom-technology", title: "Banking Insurance & Fintech" })).title).toBe("Banking Insurance & Fintech");
  });

  it("Logistics: only the truncated CMS 'More detail' gains the Aviation sentence", async () => {
    const { sectors } = await page(LIVE);
    const logistics = sectors.find((s) => s.id === "logistics-transport-tourism")!;
    expect(logistics.summary).toMatch(/^CX operations, workforce management, .*business intelligence\. Aviation-specific services include passenger handling support/);
    expect(withFigmaSectorCopy(card({ id: "logistics-transport-tourism", summary: "Edited by the Content Team." })).summary).toBe("Edited by the Content Team.");
  });

  it("Telecom tags follow the Figma order only when the set is exactly the Figma set", async () => {
    const { sectors } = await page(LIVE);
    expect(sectors[0].tags).toEqual([
      "High contact volumes",
      "24/7 coverage",
      "Channel migration",
      "First-contact resolution",
      "Scale without losing discipline",
    ]);
    const edited = ["24/7 coverage", "New tag"];
    expect(withFigmaSectorCopy(card({ id: "telecom-technology", tags: edited })).tags).toEqual(edited);
  });
});

describe("sector photos (VIS-15)", () => {
  it("each live CMS Rectangle-109 placeholder resolves to its own sector's Figma photo", async () => {
    const { sectors } = await page(LIVE);
    expect(sectors.map((s) => s.image?.src)).toEqual(APPROVED_SECTOR_ORDER.map((slug) => `/assets/industries/sectors/${slug}.webp`));
    expect(new Set(sectors.map((s) => s.image?.src)).size).toBe(6);
  });

  it("a different CMS photo, chosen later, wins", async () => {
    const own = up("new-telecom-photo.jpg");
    const items = LIVE.map((r) => (r.databaseId === 9602 ? { ...r, featuredImage: own } : r));
    const { sectors } = await page(items);
    expect(sectors[0].image?.src).toBe(own.src);
  });

  it("the Figma photo is only ever mapped for the approved sectors", () => {
    expect(sectorPhoto("healthcare-2")).toBeNull();
    expect(sectorPhoto("telecom-technology-2")?.src).toBe("/assets/industries/sectors/telecom-technology.webp");
  });

  it.each([...APPROVED_SECTOR_ORDER])("%s: the shipped asset is the full-resolution 16:9 Figma fill (>= 2400 px wide)", async (slug) => {
    const meta = await sharp(`public/assets/industries/sectors/${slug}.webp`).metadata();
    expect(meta.width).toBeGreaterThanOrEqual(2400);
    expect(Math.abs(meta.width! / meta.height! - 2880 / 1607)).toBeLessThan(0.01);
  });
});
