import { describe, expect, it, vi } from "vitest";
import { sectorPhoto } from "@/lib/industries";
import { getHomeCapabilities, getHomeIndustries } from "@/lib/home";
import { toSectors } from "@/lib/industries";
import type { getIndustries, getSolutions } from "@/lib/wp/api";
import type { IndustryListItem, Solution } from "@/lib/wp/types";

const CMS = "https://cms.infoline.om";
const NO_CTA = { label: null, url: null };

const solution = (over: Partial<Solution> = {}): Solution => ({
  title: "CX Operations",
  uri: "/solutions/cx-operations/",
  icon: { src: `${CMS}/wp-content/uploads/icon.png`, alt: "" },
  image: null,
  pillarLabel: null,
  family: null,
  headline: null,
  summary: "One-line summary",
  menuOrder: null,
  problemStatement: null,
  services: [],
  cta: NO_CTA,
  ...over,
});

const industry = (over: Partial<IndustryListItem> = {}): IndustryListItem => ({
  databaseId: 1,
  menuOrder: null,
  headline: null,
  icon: null,
  title: "Telecom & Technology",
  uri: "/industry/telecom-technology/",
  intro: "Telecom intro",
  image: null,
  featuredImage: { src: `${CMS}/wp-content/uploads/telecom.png`, alt: "" },
  cta: NO_CTA,
  procurementTitles: [],
  ...over,
});

const solutions = (items: Solution[] | Error) =>
  vi.fn(async () => {
    if (items instanceof Error) throw items;
    return { items } as never;
  }) as unknown as typeof getSolutions;
const industries = (items: IndustryListItem[] | Error) =>
  vi.fn(async () => {
    if (items instanceof Error) throw items;
    return { items } as never;
  }) as unknown as typeof getIndustries;

describe("getHomeCapabilities", () => {
  it("requests the page locale and maps CMS fields, keeping CMS order and count", async () => {
    const fn = solutions([solution(), solution({ title: "Second", uri: "/solutions/second/", icon: null, summary: null })]);
    const r = await getHomeCapabilities("ar", { solutions: fn });
    expect(fn).toHaveBeenCalledWith("ar");
    expect(r.status).toBe("ok");
    expect(r.items.map((i) => i.title)).toEqual(["CX Operations", "Second"]);
    expect(r.items[0]).toMatchObject({
      id: "cx-operations",
      description: "One-line summary",
      href: "/solutions#cat-cx-operations",
    });
    expect(r.items[1]).toMatchObject({ icon: null, description: null });
  });

  it("uses the serviceSummary (not a hero field) as the description, in the served order", async () => {
    const r = await getHomeCapabilities("en", {
      solutions: solutions([
        solution({ title: "B", uri: "/solutions/b/", summary: "B summary", menuOrder: 10 }),
        solution({ title: "A", uri: "/solutions/a/", summary: "A summary", menuOrder: 20 }),
      ]),
    });
    expect(r.items.map((i) => [i.title, i.description])).toEqual([["B", "B summary"], ["A", "A summary"]]);
  });

  it("is dynamic: three records give three items, ten give ten", async () => {
    const make = (n: number) => Array.from({ length: n }, (_, i) => solution({ title: `S${i}`, uri: `/solutions/s${i}/` }));
    expect((await getHomeCapabilities("en", { solutions: solutions(make(3)) })).items).toHaveLength(3);
    expect((await getHomeCapabilities("en", { solutions: solutions(make(10)) })).items).toHaveLength(10);
  });

  it("percent-encodes Arabic slugs in the anchor, matching the Solutions page id", async () => {
    const r = await getHomeCapabilities("ar", { solutions: solutions([solution({ uri: "/ar/solutions/%D8%AE%D8%AF%D9%85%D8%A9/" })]) });
    expect(r.items[0].id).toBe("خدمة");
    expect(r.items[0].href).toBe(`/solutions#cat-${encodeURIComponent("خدمة")}`);
  });

  it("drops untitled records and returns empty (never static content) for none", async () => {
    expect((await getHomeCapabilities("en", { solutions: solutions([solution({ title: "  " })]) })).status).toBe("empty");
    expect(await getHomeCapabilities("en", { solutions: solutions([]) })).toEqual({ status: "empty", items: [] });
  });

  it("resolves error with no items when the CMS fails", async () => {
    expect(await getHomeCapabilities("en", { solutions: solutions(new Error("boom")) })).toEqual({ status: "error", items: [] });
  });
});

describe("getHomeIndustries", () => {
  it("requests the page locale and maps title, summary, photo and the sector anchor", async () => {
    const fn = industries([industry()]);
    const r = await getHomeIndustries("en", { industries: fn });
    expect(fn).toHaveBeenCalledWith("en");
    expect(r.items[0]).toEqual({
      id: "telecom-technology",
      title: "Telecom & Technology",
      description: "Telecom intro",
      image: `${CMS}/wp-content/uploads/telecom.png`,
      icon: null,
      href: "/industries#sec-telecom-technology",
    });
  });

  it("takes the rail icon from the CMS sectorIcon only: no slug-based static icon, no icon without the field", async () => {
    const withIcon = industry({ icon: { src: `${CMS}/wp-content/uploads/telecom-icon.png`, alt: "" } });
    const r = await getHomeIndustries("en", { industries: industries([withIcon, industry({ title: "Government", uri: "/industry/government/" })]) });
    expect(r.items[0].icon).toBe(`${CMS}/wp-content/uploads/telecom-icon.png`);
    expect(r.items[1].icon).toBeNull(); // slug "government" no longer maps to a bundled icon
  });

  it("an unsafe icon URL is dropped", async () => {
    const r = await getHomeIndustries("en", { industries: industries([industry({ icon: { src: "javascript:alert(1)", alt: "" } })]) });
    expect(r.items[0].icon).toBeNull();
  });

  it("anchors are exactly the ids the Industries page renders (same records, same disambiguation)", async () => {
    const items = [
      industry({ databaseId: 1, uri: "/industry/a/" }),
      industry({ databaseId: 2, uri: "/industry/a/", title: "A again" }),
      industry({ databaseId: 3, uri: "/industry/b/", title: "B" }),
    ];
    const home = await getHomeIndustries("en", { industries: industries(items) });
    expect(home.items.map((i) => i.href.split("#sec-")[1])).toEqual(toSectors(items).map((s) => encodeURIComponent(s.id)));
  });

  it("keeps a record with no media or summary; its photo is the Figma sector photo, never an English CMS photo", async () => {
    const r = await getHomeIndustries("ar", { industries: industries([industry({ featuredImage: null, image: null, intro: "  " })]) });
    expect(r.items[0].description).toBeNull();
    expect(r.items[0].image).toBe(sectorPhoto(r.items[0].id)?.src ?? null);
  });

  it("the exact known non-Figma CMS photo of its record becomes the Figma photo; another CMS photo wins", async () => {
    const known = await getHomeIndustries("en", {
      industries: industries([industry({ featuredImage: { src: `${CMS}/wp-content/uploads/2026/09/Rectangle-109.png`, alt: "" } })]),
    });
    expect(known.items[0].image).toBe("/assets/industries/sectors/telecom-technology.webp");
    const own = await getHomeIndustries("en", {
      industries: industries([industry({ featuredImage: { src: `${CMS}/wp-content/uploads/2026/12/new-telecom.jpg`, alt: "" } })]),
    });
    expect(own.items[0].image).toBe(`${CMS}/wp-content/uploads/2026/12/new-telecom.jpg`);
  });

  it("Arabic rail: telecom-2 with the DEMO file shows the Figma photo; healthcare-2 with it is left alone", async () => {
    const demo = { src: `${CMS}/wp-content/uploads/2026/09/images.png`, alt: "" };
    const r = await getHomeIndustries("ar", {
      industries: industries([
        industry({ databaseId: 2, uri: "/ar/industry/telecom-2/", title: "الاتصالات", featuredImage: null, image: demo }),
        industry({ databaseId: 3, uri: "/ar/industry/healthcare-2/", title: "الرعاية الصحية", featuredImage: null, image: demo }),
      ]),
    });
    expect(r.items.map((i) => i.image)).toEqual(["/assets/industries/sectors/telecom-technology.webp", demo.src]);
  });

  it("does not use a missing image as a reason to drop the record", async () => {
    const r = await getHomeIndustries("ar", { industries: industries([industry({ featuredImage: null })]) });
    expect(r.status).toBe("ok");
    expect(r.items).toHaveLength(1);
  });

  it("empty and error never fall back to static sectors", async () => {
    expect(await getHomeIndustries("en", { industries: industries([]) })).toEqual({ status: "empty", items: [] });
    expect(await getHomeIndustries("en", { industries: industries(new Error("x")) })).toEqual({ status: "error", items: [] });
  });
});
