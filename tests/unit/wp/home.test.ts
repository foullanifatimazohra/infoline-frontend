import { describe, expect, it, vi } from "vitest";
import { sectorPhoto } from "@/lib/industries";
import { getHomeCapabilities, getHomeIndustries, withManagedBranchCapability, type HomeCapability } from "@/lib/home";
import { afterEach, beforeEach } from "vitest";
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
  // These cases describe the published (Production) behaviour; the Preview-only ninth card is covered below.
  beforeEach(() => {
    vi.stubEnv("VERCEL_ENV", "production");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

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
      figmaIcon: "/assets/home-1/sector-icons/telecom-technology.svg",
      collapsedFocusX: null, // a CMS photo keeps the default centre crop
      href: "/industries#sec-telecom-technology",
    });
  });

  it("VIS-04: an empty CMS icon takes the Figma icon of the six approved sectors only; a CMS icon wins; unapproved and Arabic records get none", async () => {
    const approved = ["telecom-technology", "government-public-services", "banking-insurance-fintech", "utilities-energy-environment", "logistics-transport-tourism", "real-estate-commercial-consumer"];
    const r = await getHomeIndustries("en", {
      industries: industries([
        ...approved.map((slug, i) => industry({ databaseId: i + 10, title: slug, uri: `/industry/${slug}/` })),
        industry({ databaseId: 99, title: "Healthcare", uri: "/industry/healthcare/" }),
      ]),
    });
    expect(r.items.slice(0, 6).map((i) => i.figmaIcon)).toEqual(approved.map((s) => `/assets/home-1/sector-icons/${s}.svg`));
    expect(new Set(r.items.slice(0, 6).map((i) => i.figmaIcon)).size).toBe(6);
    const withCms = await getHomeIndustries("en", {
      industries: industries([industry({ icon: { src: `${CMS}/wp-content/uploads/telecom-icon.png`, alt: "" } })]),
    });
    expect(withCms.items[0].icon).toBe(`${CMS}/wp-content/uploads/telecom-icon.png`);
    expect(withCms.items[0].figmaIcon).toBeNull();
    expect(r.items.find((i) => i.title === "Healthcare")?.figmaIcon).toBeNull();
    const ar = await getHomeIndustries("ar", { industries: industries([industry({ title: "الاتصالات", uri: "/industry/telecom-2/" })]) });
    expect(ar.items[0].figmaIcon).toBeNull();
  });

  it("VIS-03: the pill crop applies only to the approved Figma photo of the four cropped sectors", async () => {
    const mk = (slug: string, featuredImage: IndustryListItem["featuredImage"]) =>
      industry({ title: slug, uri: `/industry/${slug}/`, featuredImage });
    const r = await getHomeIndustries("en", {
      industries: industries([
        mk("government-public-services", null),
        mk("banking-insurance-fintech", null),
        mk("utilities-energy-environment", null),
        mk("real-estate-commercial-consumer", null),
        mk("logistics-transport-tourism", null),
        mk("telecom-technology", { src: `${CMS}/wp-content/uploads/own.png`, alt: "" }),
      ]),
    });
    const focus = Object.fromEntries(r.items.map((i) => [i.title, i.collapsedFocusX]));
    expect(focus).toEqual({
      "government-public-services": 65.4,
      "banking-insurance-fintech": 61.6,
      "utilities-energy-environment": 38.5,
      "real-estate-commercial-consumer": 38.5,
      "logistics-transport-tourism": null,
      "telecom-technology": null,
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

describe("Home ninth capability: Managed Branch & Retail (Figma 636:22712)", () => {
  const cap = (id: string, title = id): HomeCapability => ({ id, title, description: "d", icon: null, href: `/solutions#cat-${id}` });
  const eight = ["cx-operations", "cx-transformation", "quality-as-a-service", "training-as-a-service", "business-intelligence", "technology-services", "hr-outsourcing", "workforce-management"].map((id) => cap(id));

  it("authorised English Preview appends the exact Figma card as the ninth, with the Home icon and the Solutions anchor", () => {
    const r = withManagedBranchCapability(eight, "en", true);
    expect(r).toHaveLength(9);
    expect(r[8]).toEqual({
      id: "managed-branch-retail",
      title: "Managed Branch & Retail",
      description: "Your branches, run as one managed operation.",
      icon: "/assets/home-1/services/managed-branch-retail.svg",
      href: "/solutions#cat-managed-branch-retail",
    });
  });

  it("stays at eight where the Preview gate is closed, and never in Arabic", () => {
    expect(withManagedBranchCapability(eight, "en", false)).toBe(eight);
    expect(withManagedBranchCapability(eight, "ar", true)).toBe(eight);
    expect(withManagedBranchCapability([], "en", true)).toEqual([]);
  });

  it("a published CMS record replaces it: no duplicate, CMS values untouched", () => {
    const withCms = [...eight, cap("managed-branch-retail", "CMS title")];
    expect(withManagedBranchCapability(withCms, "en", true)).toBe(withCms);
    const copy = [...eight, cap("managed-branch-retail-2", "CMS copy")];
    expect(withManagedBranchCapability(copy, "en", true)).toBe(copy);
  });

  it("follows the real deployment environment through getHomeCapabilities", async () => {
    const records = Array.from({ length: 8 }, (_, i) => solution({ title: `S${i}`, uri: `/solutions/s${i}/` }));
    for (const [env, expected] of [["preview", 9], ["development", 9], ["production", 8], ["staging", 8]] as const) {
      vi.stubEnv("VERCEL_ENV", env);
      expect((await getHomeCapabilities("en", { solutions: solutions(records) })).items).toHaveLength(expected);
    }
    vi.unstubAllEnvs();
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("NODE_ENV", "production"); // self-hosted production build
    expect((await getHomeCapabilities("en", { solutions: solutions(records) })).items).toHaveLength(8);
    vi.unstubAllEnvs();
  });
});
