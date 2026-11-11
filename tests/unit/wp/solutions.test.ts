import { describe, expect, it, vi } from "vitest";
import { getSolutionsPageData, toServices, usableSolutions } from "@/lib/solutions";
import type { getHubs, getSolutions } from "@/lib/wp/api";
import type { Solution } from "@/lib/wp/types";

const CMS = "https://cms.infoline.om";

/** Shape copied from the live CMS CX Operations record (read-only query, 2026-11-11). */
const CX: Solution = {
  title: "CX Operations",
  uri: "/solutions/cx-operations/",
  icon: { src: `${CMS}/wp-content/uploads/2026/09/customer-service-02.png`, alt: "" },
  image: { src: `${CMS}/wp-content/uploads/2026/09/Rectangle-108.png`, alt: "" },
  pillarLabel: "You own the customer. We run the operation",
  supportingDescription: "End-to-end operations, service level, quality, workforce and governance",
  problemStatement: "First paragraph.\r\n\r\nSecond paragraph.",
  services: ["Voice", "Live chat", "Voice"],
  cta: { label: "Discuss Your CX Operation", url: `${CMS}/solutions/cx-operations/` },
};
const solution = (over: Partial<Solution> = {}): Solution => ({ ...CX, ...over });

describe("toServices", () => {
  it("maps verified fields, numbers by CMS position and keeps CMS order", () => {
    const [a, b] = toServices([CX, solution({ title: "Second", uri: "/solutions/second/" })], CMS);
    expect(a).toMatchObject({
      id: "cx-operations",
      number: "01",
      title: "CX Operations",
      summary: "End-to-end operations, service level, quality, workforce and governance",
      body: ["First paragraph.", "Second paragraph."],
      tags: ["Voice", "Live chat"],
      icon: CX.icon!.src,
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
      [solution({ icon: null, image: null, supportingDescription: null, problemStatement: null, services: [], cta: { label: null, url: null } })],
      CMS,
    );
    expect(s).toMatchObject({ summary: null, body: [], tags: [], icon: null, image: null, cta: null });
  });

  it("treats unfilled [TEMPLATE] values as empty", () => {
    const [s] = toServices([solution({ supportingDescription: "[SUMMARY]", services: ["[TAG]", "Real"] })], CMS);
    expect(s.summary).toBeNull();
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

const hubs = (solutions = { heading: "Eight services", intro: "Intro." }) =>
  (async () => ({ solutions }) as Awaited<ReturnType<typeof getHubs>>) as typeof getHubs;
const list = (items: Solution[]) => (async () => ({ items, nextPage: null })) as typeof getSolutions;

describe("getSolutionsPageData", () => {
  it("cms: services plus hub heading/intro; the managed entry follows the last CMS service", async () => {
    const data = await getSolutionsPageData("en", { solutions: list([CX, solution({ uri: "/s/2/" })]), hubs: hubs() });
    expect(data).toMatchObject({ status: "cms", heading: "Eight services", intro: "Intro.", managedNumber: "03" });
    expect(data.services).toHaveLength(2);
  });

  it("empty: no services, no static fallback", async () => {
    const data = await getSolutionsPageData("ar", { solutions: list([]), hubs: hubs({ heading: "", intro: "" }) });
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
