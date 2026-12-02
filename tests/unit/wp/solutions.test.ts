import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  solutionsFallback,
  MANAGED_BRANCH_SLUG,
  getSolutionsPageData,
  heroTitle,
  isManagedBranchId,
  toHero,
  toHubLink,
  toPartnerCta,
  toServices,
  usableSolutions,
  withManagedBranchPanel,
  withSolutionIcons,
} from "@/lib/solutions";
import { resolveSolutionIcon } from "@/lib/cms-placeholders";
import { getHomeCapabilities } from "@/lib/home";
import type { getHubs, getSolutions } from "@/lib/wp/api";
import type { Hubs, Solution } from "@/lib/wp/types";

const CMS = "https://cms.infoline.om";

/** Shape copied from the live CMS CX Operations record (read-only query, 2026-11-11). */
const CX: Solution = {
  title: "CX Operations",
  uri: "/solutions/cx-operations/",
  icon: { src: `${CMS}/wp-content/uploads/2026/09/customer-service-02.png`, alt: "" },
  image: { src: `${CMS}/wp-content/uploads/2026/09/Rectangle-108.png`, alt: "" },
  pillarLabel: "You own the customer. We run the operation",
  family: "CX & BPO",
  headline: "Run the whole customer operation",
  summary: "End-to-end operations, service level, quality, workforce and governance",
  menuOrder: 10,
  problemStatement: "First paragraph.\r\n\r\nSecond paragraph.",
  services: ["Voice", "Live chat", "Voice"],
  cta: { label: "Discuss Your CX Operation", url: `${CMS}/solutions/cx-operations/` },
};
const solution = (over: Partial<Solution> = {}): Solution => ({ ...CX, ...over });

// The Figma-only ninth panel is a Preview-only fallback; the existing CMS-driven cases run on a closed gate (Production).
beforeEach(() => {
  vi.stubEnv("VERCEL_ENV", "production");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

describe("toServices", () => {
  it("maps verified fields, numbers by CMS position and keeps CMS order", () => {
    const [a, b] = toServices([CX, solution({ title: "Second", uri: "/solutions/second/" })], CMS);
    expect(a).toMatchObject({
      id: "cx-operations",
      number: "01",
      title: "CX Operations",
      family: "CX & BPO",
      headline: "Run the whole customer operation",
      summary: "End-to-end operations, service level, quality, workforce and governance",
      body: ["First paragraph.", "Second paragraph."],
      tags: ["Voice", "Live chat"],
      icon: CX.icon!.src, // toServices keeps the CMS value; the catalogue swaps the shared placeholder (withSolutionIcons)
      image: { src: CX.image!.src, alt: "" },
    });
    expect(b).toMatchObject({ id: "second", number: "02" });
  });

  it("does not map pillarLabel (the CMS holds a headline there on one record, 'Pillar 03' on the rest)", () => {
    expect(JSON.stringify(toServices([CX], CMS))).not.toContain("You own the customer");
  });

  it("drops a CTA that points at the CMS host and keeps a public path or external URL", () => {
    expect(toServices([CX], CMS)[0].cta).toBeNull();
    expect(toServices([solution({ cta: { label: "Go", url: "/contact" } })], CMS)[0].cta).toEqual({ label: "Go", href: "/contact" });
    expect(toServices([solution({ cta: { label: "Go", url: "https://example.com/x" } })], CMS)[0].cta).toEqual({
      label: "Go",
      href: "https://example.com/x",
    });
  });

  it("needs both a label and a valid destination for a CTA", () => {
    expect(toServices([solution({ cta: { label: null, url: "/contact" } })], CMS)[0].cta).toBeNull();
    expect(toServices([solution({ cta: { label: "Go", url: "javascript:alert(1)" } })], CMS)[0].cta).toBeNull();
    expect(toServices([solution({ cta: { label: "Go", url: null } })], CMS)[0].cta).toBeNull();
  });

  it("omits what the CMS leaves empty: bare record, no placeholder", () => {
    const [s] = toServices(
      [solution({ icon: null, image: null, family: null, headline: null, summary: null, problemStatement: null, services: [], cta: { label: null, url: null } })],
      CMS,
    );
    expect(s).toMatchObject({ family: null, headline: null, summary: null, body: [], tags: [], icon: null, image: null, cta: null });
  });

  it("treats unfilled [TEMPLATE] values as empty", () => {
    const [s] = toServices([solution({ family: "[FAMILY]", headline: "[HEADLINE]", summary: "[SUMMARY]", services: ["[TAG]", "Real"] })], CMS);
    expect(s.summary).toBeNull();
    expect(s.family).toBeNull();
    expect(s.headline).toBeNull();
    expect(s.tags).toEqual(["Real"]);
  });

  it("rejects unsafe image sources and keeps media alt text", () => {
    expect(toServices([solution({ image: { src: "javascript:alert(1)", alt: "x" } })], CMS)[0].image).toBeNull();
    expect(toServices([solution({ image: { src: "/p.png", alt: " Team " } })], CMS)[0].image).toEqual({ src: "/p.png", alt: "Team" });
  });

  it("does not cap the record count and decodes Arabic slugs", () => {
    const many = Array.from({ length: 15 }, (_, i) => solution({ title: `S${i}`, uri: `/ar/solutions/${encodeURIComponent("خدمة")}-${i}/` }));
    const services = toServices(many, CMS);
    expect(services).toHaveLength(15);
    expect(services[14].number).toBe("15");
    expect(services[0].id).toBe("خدمة-0");
  });

  it("drops untitled records and duplicate URIs", () => {
    expect(usableSolutions([CX, CX, solution({ title: " ", uri: "/x/" })])).toHaveLength(1);
  });
});

const NO_BUTTON = { label: null, url: null };
const hubValue = (over: Partial<Hubs["solutions"]> = {}): Hubs["solutions"] => ({
  heading: "Eight services",
  intro: "Intro.",
  hero: { titleLead: null, titleAccent: null, description: null, primary: NO_BUTTON, secondary: NO_BUTTON },
  partnerCta: { heading: null, description: null, primary: NO_BUTTON, secondary: NO_BUTTON },
  faq: { heading: null, items: [] },
  ...over,
});
const hubs = (solutions: Hubs["solutions"] = hubValue()) =>
  (async () => ({ solutions }) as Awaited<ReturnType<typeof getHubs>>) as typeof getHubs;
const list = (items: Solution[]) => (async () => ({ items, nextPage: null })) as typeof getSolutions;

describe("getSolutionsPageData", () => {
  it("cms: services plus hub heading/intro; the managed entry follows the last CMS service", async () => {
    const data = await getSolutionsPageData("en", { solutions: list([CX, solution({ uri: "/s/2/" })]), hubs: hubs() });
    expect(data).toMatchObject({ status: "cms", heading: "Eight services", intro: "Intro.", managedNumber: "03" });
    expect(data.services).toHaveLength(2);
  });

  it("empty: no services, no static fallback", async () => {
    const data = await getSolutionsPageData("ar", { solutions: list([]), hubs: hubs(hubValue({ heading: "", intro: "" })) });
    expect(data).toMatchObject({ status: "empty", services: [], heading: null, intro: null });
  });

  it("error: a failing list reports error, and a failing hub does not hide the services", async () => {
    const failing = vi.fn(async () => {
      throw new Error("down");
    });
    expect((await getSolutionsPageData("en", { solutions: failing as never, hubs: hubs() })).status).toBe("error");
    const data = await getSolutionsPageData("en", { solutions: list([CX]), hubs: failing as never });
    expect(data).toMatchObject({ status: "cms", heading: null, intro: null });
  });
});

describe("new Backend fields (2026-11-15)", () => {
  it("maps family, headline and summary from their own fields, never from pillarLabel or a hero field", () => {
    const [s] = toServices([solution({ family: " CX & BPO ", headline: "Headline", summary: "Summary", pillarLabel: "Pillar 03" })], CMS);
    expect(s).toMatchObject({ family: "CX & BPO", headline: "Headline", summary: "Summary" });
    expect(JSON.stringify(s)).not.toContain("Pillar 03");
  });

  it("empty family/headline/summary stay null: no static restore, no copy from another record", () => {
    const [a, b] = toServices(
      [solution({ family: null, headline: "", summary: "   " }), solution({ uri: "/solutions/second/", family: "Second family", headline: null, summary: null })],
      CMS,
    );
    expect(a).toMatchObject({ family: null, headline: null, summary: null });
    expect(b).toMatchObject({ family: "Second family", headline: null, summary: null });
  });

  it("keeps the served (menu_order) order and numbers by that position: nothing is re-sorted", () => {
    const services = toServices(
      [30, 10, 20].map((menuOrder, i) => solution({ title: `S${menuOrder}`, uri: `/solutions/s${i}/`, menuOrder })),
      CMS,
    );
    expect(services.map((s) => [s.number, s.title])).toEqual([["01", "S30"], ["02", "S10"], ["03", "S20"]]);
  });

  it("Arabic text is preserved as served", () => {
    const [s] = toServices([solution({ family: "تجربة العملاء", headline: "عنوان", summary: "ملخص" })], CMS);
    expect(s).toMatchObject({ family: "تجربة العملاء", headline: "عنوان", summary: "ملخص" });
  });
});

describe("Solutions hub groups", () => {
  const btn = (label: string | null, url: string | null) => ({ label, url });
  const full = hubValue({
    hero: {
      titleLead: "Lead",
      titleAccent: "Accent",
      description: "Desc",
      primary: btn("Talk", "/contact"),
      secondary: btn("Catalogue", "#catalogue"),
    },
    partnerCta: { heading: "Partner", description: "PD", primary: btn("Explore", "/contact"), secondary: btn("More", "https://example.com/x") },
    faq: { heading: "FAQ", items: [{ question: "Q1", answer: "A1" }, { question: "Q2", answer: "A2" }] },
  });

  it("maps hero segments, paragraph and buttons", () => {
    expect(toHero(full, CMS)).toEqual({
      titleLead: "Lead",
      titleAccent: "Accent",
      description: "Desc",
      primary: { label: "Talk", href: "/contact" },
      secondary: { label: "Catalogue", href: "#catalogue" },
    });
    expect(heroTitle(toHero(full, CMS))).toBe("Lead Accent");
  });

  it("lead and accent are independent; an empty hero has no title", () => {
    expect(heroTitle(toHero(hubValue({ hero: { ...full.hero, titleLead: null } }), CMS))).toBe("Accent");
    expect(heroTitle(toHero(hubValue(), CMS))).toBeNull();
    expect(toHero(null, CMS)).toMatchObject({ titleLead: null, primary: null, secondary: null });
  });

  it("CTA validation: label and a public destination are both required", () => {
    expect(toHubLink(btn("Go", "/contact"), CMS)).toEqual({ label: "Go", href: "/contact" });
    expect(toHubLink(btn("Go", "https://example.com/x"), CMS)).toEqual({ label: "Go", href: "https://example.com/x" });
    expect(toHubLink(btn(null, "/contact"), CMS)).toBeNull();
    expect(toHubLink(btn("Go", null), CMS)).toBeNull();
    expect(toHubLink(btn("Go", "javascript:alert(1)"), CMS)).toBeNull();
    expect(toHubLink(btn("Go", `${CMS}/solutions/x/`), CMS)).toBeNull(); // the headless host is not public
    expect(toHubLink(btn("Go", "//evil.example"), CMS)).toBeNull();
    expect(toHubLink(btn("[LABEL]", "/contact"), CMS)).toBeNull();
  });

  it("the partner band needs a heading; each button needs label + destination; there is no placeholder button", () => {
    expect(toPartnerCta(full, CMS)).toEqual({
      heading: "Partner",
      description: "PD",
      primary: { label: "Explore", href: "/contact" },
      secondary: { label: "More", href: "https://example.com/x" },
    });
    expect(toPartnerCta(hubValue({ partnerCta: { ...full.partnerCta, heading: null } }), CMS)).toBeNull();
    expect(toPartnerCta(hubValue({ partnerCta: { ...full.partnerCta, secondary: btn("More", null) } }), CMS)?.secondary).toBeNull();
    expect(toPartnerCta(null, CMS)).toBeNull();
  });

  it("page data carries hero, partner CTA and FAQ; the FAQ is omitted without a complete pair", async () => {
    const data = await getSolutionsPageData("en", { solutions: list([CX]), hubs: hubs(full) });
    expect(data.hero.titleAccent).toBe("Accent");
    expect(data.partnerCta?.heading).toBe("Partner");
    expect(data.faq).toEqual({ heading: "FAQ", items: [{ question: "Q1", answer: "A1" }, { question: "Q2", answer: "A2" }] });

    const half = hubValue({ faq: { heading: "FAQ", items: [{ question: "Only a question", answer: "" }, { question: "", answer: "Only an answer" }] } });
    // No complete CMS pair: the approved fallback FAQ is shown instead (never merged).
    expect((await getSolutionsPageData("en", { solutions: list([CX]), hubs: hubs(half) })).faq).toEqual(solutionsFallback("en").faq);
    const noHeading = hubValue({ faq: { heading: null, items: [{ question: "Q", answer: "A" }] } });
    expect((await getSolutionsPageData("en", { solutions: list([CX]), hubs: hubs(noHeading) })).faq).toEqual({ heading: null, items: [{ question: "Q", answer: "A" }] });
  });

  it("empty hub: the Figma-derived fallback fills hero, partner CTA and FAQ", async () => {
    const data = await getSolutionsPageData("en", { solutions: list([CX]), hubs: hubs(hubValue()) });
    const fb = solutionsFallback("en");
    expect(data.hero).toEqual(fb.hero);
    expect(data.hero.titleLead).toBe("Trusted operations. Nine ways to improve performance.");
    expect(data.partnerCta).toEqual(fb.partnerCta);
    expect(data.faq).toEqual(fb.faq);
    // The four Figma questions (636:19104), answers from the accepted pre-CMS copy.
    expect(fb.faq.items).toHaveLength(4);
  });

  it("a failing hub falls back for hero/partner/FAQ and keeps the services", async () => {
    const failing = vi.fn(async () => {
      throw new Error("down");
    });
    const data = await getSolutionsPageData("en", { solutions: list([CX]), hubs: failing as never });
    const fb = solutionsFallback("en");
    expect(data).toMatchObject({ status: "cms", partnerCta: fb.partnerCta, faq: fb.faq });
    expect(data.hero).toEqual(fb.hero);
  });
});

describe("Managed Branch & Retail as a CMS record", () => {
  const make = (n: number, extra: Solution[] = []) => [
    ...Array.from({ length: n }, (_, i) => solution({ title: `S${i + 1}`, uri: `/solutions/s${i + 1}/` })),
    ...extra,
  ];
  const managed = solution({ title: "Managed Branch & Retail Services", uri: `/solutions/${MANAGED_BRANCH_SLUG}/`, summary: "From the CMS" });

  it("recognises the existing page's slug and its Polylang copy only", () => {
    expect(isManagedBranchId("managed-branch-retail")).toBe(true);
    expect(isManagedBranchId("managed-branch-retail-2")).toBe(true);
    expect(isManagedBranchId("managed-branch-retail-services")).toBe(false);
    expect(isManagedBranchId("cx-operations")).toBe(false);
  });

  it("not published: eight services keep the static Managed Branch entry as the ninth, numbered by count", async () => {
    const data = await getSolutionsPageData("en", { solutions: list(make(8)), hubs: hubs() });
    expect(data.managedNumber).toBe("09");
    expect(data.services).toHaveLength(8);
  });

  it("published: it renders as a normal catalogue record and the static entry steps aside", async () => {
    const data = await getSolutionsPageData("en", { solutions: list(make(8, [managed])), hubs: hubs() });
    expect(data.managedNumber).toBeNull();
    expect(data.services).toHaveLength(9);
    expect(data.services[8]).toMatchObject({ id: "managed-branch-retail", number: "09", summary: "From the CMS" });
  });

  it("works wherever the Content Team orders it, and for the Arabic copy", async () => {
    const ar = solution({ title: "فروع", uri: "/ar/solutions/managed-branch-retail-2/" });
    const data = await getSolutionsPageData("ar", { solutions: list([ar, ...make(2)]), hubs: hubs() });
    expect(data.managedNumber).toBeNull();
    expect(data.services[0]).toMatchObject({ number: "01", id: "managed-branch-retail-2" });
  });

  it("the standalone page keeps its own rail: the other services, then its entry numbered after them", async () => {
    const data = await getSolutionsPageData("en", { solutions: list(make(3, [managed])), hubs: hubs() });
    expect(data.managedPage.services.map((s) => s.title)).toEqual(["S1", "S2", "S3"]);
    expect(data.managedPage.number).toBe("04");
    const none = await getSolutionsPageData("en", { solutions: list(make(3)), hubs: hubs() });
    expect(none.managedPage.number).toBe("04");
  });

  it("dynamic record counts: nothing assumes eight or nine", async () => {
    for (const n of [0, 1, 5, 12]) {
      const data = await getSolutionsPageData("en", { solutions: list(make(n)), hubs: hubs() });
      expect(data.services).toHaveLength(n);
      if (n) expect(data.managedNumber).toBe(String(n + 1).padStart(2, "0"));
    }
  });
});

describe("Solutions service icons (Figma 636:21781)", () => {
  const SHARED = `${CMS}/wp-content/uploads/2026/09/customer-service-02.png`;
  const SLUGS = [
    "cx-operations",
    "cx-transformation",
    "quality-as-a-service",
    "training-as-a-service",
    "business-intelligence",
    "workforce-management",
    "technology-services",
    "hr-outsourcing",
    "managed-branch-retail",
  ];

  it("each of the nine services maps the shared placeholder to its own, distinct Figma icon", () => {
    const icons = SLUGS.map((slug) => resolveSolutionIcon(slug, SHARED));
    expect(icons).toEqual(SLUGS.map((slug) => `/assets/solutions/icons/${slug}.svg`));
    expect(new Set(icons).size).toBe(9);
  });

  it("matches the Polylang copy through the base slug and the exact file only", () => {
    const raw = toServices([solution({ title: "WFM", uri: "/solutions/workforce-management-2/", icon: { src: SHARED, alt: "" } })], CMS);
    expect(raw[0].icon).toBe(SHARED); // Home reads toServices and applies its own icons
    const [s] = withSolutionIcons(raw);
    expect(s.icon).toBe("/assets/solutions/icons/workforce-management.svg");
  });

  it("Home What we do keeps its own Home icons (the Solutions swap does not leak into lib/home)", async () => {
    const items = [solution({ title: "WFM", uri: "/solutions/workforce-management/", icon: { src: SHARED, alt: "" } })];
    const home = await getHomeCapabilities("en", { solutions: (async () => ({ items, nextPage: null })) as never });
    expect(home.items[0].icon).toBe("/assets/home-1/services/workforce-management.svg");
  });

  it("a different CMS icon wins, an unknown slug keeps the CMS icon, no icon stays empty", () => {
    const own = `${CMS}/wp-content/uploads/2027/01/own.svg`;
    expect(resolveSolutionIcon("hr-outsourcing", own)).toBe(own);
    expect(resolveSolutionIcon("something-else", SHARED)).toBe(SHARED);
    expect(resolveSolutionIcon("hr-outsourcing", null)).toBeNull();
  });
});

describe("Ninth service panel (Figma 636:22532, Preview only)", () => {
  const eight = Array.from({ length: 8 }, (_, i) => solution({ title: `S${i + 1}`, uri: `/solutions/s${i + 1}/` }));

  it("English authorised Preview with no CMS record: Figma copy, icon, photo and button as the ninth panel", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    const data = await getSolutionsPageData("en", { solutions: list(eight), hubs: hubs() });
    expect(data.services).toHaveLength(9);
    expect(data.managedNumber).toBeNull();
    expect(data.services[8]).toMatchObject({
      id: "managed-branch-retail",
      number: "09",
      title: "Managed Branch & Retail Services",
      headline: "Your branches, run as one managed operation.",
      summary:
        "People, operations, training, quality, workforce management, performance, governance and technology for branch and retail operations.",
      tags: [],
      icon: "/assets/solutions/icons/managed-branch-retail.svg",
      image: { src: "/assets/solutions/panels/managed-branch-retail.webp", alt: "" },
      cta: { label: "Talk to Our Team", href: "/contact" },
    });
    // the standalone page still lists the other eight and numbers itself after them
    expect(data.managedPage.services).toHaveLength(8);
    expect(data.managedPage.number).toBe("09");
  });

  it("is closed on Production, unknown environments and self-hosted production builds", () => {
    const base = toServices(eight, CMS);
    expect(withManagedBranchPanel(base, "en", false)).toBe(base);
  });

  it("never replaces a CMS record, and Arabic gets none", () => {
    const base = toServices([...eight, solution({ title: "Managed", uri: "/solutions/managed-branch-retail/", summary: "CMS" })], CMS);
    expect(withManagedBranchPanel(base, "en", true)).toBe(base);
    const plain = toServices(eight, CMS);
    expect(withManagedBranchPanel(plain, "ar", true)).toBe(plain);
    expect(withManagedBranchPanel([], "en", true)).toEqual([]);
  });
});

describe("Solutions CTA labels (QA-07, Figma 636:21781 Button instances)", () => {
  // Read directly from the nine Figma Button layers: 636:21867, 21954, 22041, 22128, 22215, 22302, 22389, 22476, 22563.
  const FIGMA_CTA = {
    "cx-operations": "Discuss Your CX Operation",
    "cx-transformation": "Book a CX Workshop",
    "quality-as-a-service": "Discuss Quality",
    "training-as-a-service": "Build a Training Programme",
    "business-intelligence": "Discuss BI & Reporting",
    "workforce-management": "Discuss Workforce Planning",
    "technology-services": "Explore Technology Services",
    "hr-outsourcing": "Discuss HR Outsourcing",
  } as const;

  it("the eight service fallbacks carry the exact Figma label, with the existing /contact fallback destination", () => {
    const { services } = solutionsFallback("en");
    for (const [slug, label] of Object.entries(FIGMA_CTA)) expect(services[slug].ctaLabel).toBe(label);
  });

  it("the Preview ninth panel carries the Figma label 'Talk to Our Team' and the same safe destination", () => {
    const ninth = withManagedBranchPanel([{ id: "cx-operations" } as never], "en", true).at(-1)!;
    expect(ninth.cta).toEqual({ label: "Talk to Our Team", href: "/contact" });
  });
});
