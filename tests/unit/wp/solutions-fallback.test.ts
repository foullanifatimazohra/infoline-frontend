import { describe, expect, it } from "vitest";
import { correctedCatalogueHeading, correctedCatalogueIntro, APPROVED_SERVICE_ORDER, toServices, withServiceFallback, withoutPlaceholderPhotos } from "@/lib/solutions";
import type { Solution } from "@/lib/wp/types";

const record = (slug: string, over: Partial<Solution> = {}): Solution => ({
  title: slug,
  uri: `/solutions/${slug}/`,
  icon: null,
  image: null,
  pillarLabel: null,
  family: null,
  headline: null,
  summary: null,
  menuOrder: null,
  problemStatement: null,
  services: [],
  cta: { label: null, url: null },
  ...over,
});

// Live CMS order on 2026-12-01 (no menuOrder set, newest first).
const LIVE = [
  "hr-outsourcing",
  "technology-services",
  "workforce-management",
  "business-intelligence",
  "training-as-a-service",
  "quality-as-a-service",
  "cx-transformation",
  "cx-operations",
].map((s) => record(s));

describe("service order", () => {
  it("uses the approved order while the CMS sets no menuOrder", () => {
    expect(toServices(LIVE).map((s) => s.id)).toEqual(APPROVED_SERVICE_ORDER.slice(0, 8));
    expect(toServices(LIVE)[0].number).toBe("01");
  });

  it("keeps the approved order while any record has no menuOrder (one numbered record is not an order)", () => {
    const partial = LIVE.map((r, i) => ({ ...r, menuOrder: i === 0 ? 5 : null }));
    expect(toServices(partial).map((s) => s.id)[0]).toBe("cx-operations");
  });

  it("keeps the CMS order once every record has a menuOrder", () => {
    const ordered = LIVE.map((r, i) => ({ ...r, menuOrder: i + 1 }));
    expect(toServices(ordered).map((s) => s.id)[0]).toBe("hr-outsourcing");
  });

  it("puts unknown records after the known ones, in served order", () => {
    const ids = toServices([record("zz-new"), ...LIVE]).map((s) => s.id);
    expect(ids.at(-1)).toBe("zz-new");
  });
});

describe("per-service fallback", () => {
  const [cx] = toServices([record("cx-operations")]);

  it("fills empty fields from the Figma service panels (EN)", () => {
    const s = withServiceFallback(cx, "en");
    expect(s.headline).toBe("You own the customer. We run the operation.");
    expect(s.summary).toBe("End-to-end operations, service level, quality, workforce and governance.");
    expect(s.cta).toEqual({ label: "Discuss Your CX Operation", href: "/contact" });
  });

  it("CMS values win", () => {
    const s = withServiceFallback({ ...cx, headline: "CMS headline", cta: { label: "CMS", href: "/x" } }, "en");
    expect(s.headline).toBe("CMS headline");
    expect(s.cta).toEqual({ label: "CMS", href: "/x" });
  });

  it("matches Polylang copies by base slug; Arabic has no invented copy (Figma has no Arabic)", () => {
    const [cx] = toServices([record("cx-operations-2")]);
    const ar = withServiceFallback(cx, "ar");
    expect(ar.headline).toBeNull();
    expect(ar.image?.src).toBe("/assets/solutions/panels/cx-operations.webp");
  });

  it("uses the Figma panel copy for every service (636:21781)", () => {
    const [tech, hr] = toServices([record("technology-services"), record("hr-outsourcing")]).map((s) => withServiceFallback(s, "en"));
    expect(tech.summary).toMatch(/^Omnichannel, analytics, AI-assisted quality scoring/);
    expect(hr.headline).toBe("You direct the work. We carry the employment administration.");
    expect(hr.cta?.label).toBe("Discuss HR Outsourcing");
  });

  it("the verified placeholder file is replaced by each service's Figma photo", () => {
    const shared = { src: "https://cms.infoline.om/wp-content/uploads/2026/09/Rectangle-108.png", alt: "" };
    const list = withoutPlaceholderPhotos(toServices([record("cx-operations", { image: shared }), record("cx-transformation", { image: shared })]));
    expect(list.map((s) => withServiceFallback(s, "en").image?.src)).toEqual([
      "/assets/solutions/panels/cx-operations.webp",
      "/assets/solutions/panels/cx-transformation.webp",
    ]);
  });

  it("any other CMS photo wins, including one deliberately reused on several services", () => {
    const own = { src: "https://cms.infoline.om/wp-content/uploads/2026/12/team.jpg", alt: "Team" };
    const list = withoutPlaceholderPhotos(toServices([record("cx-operations", { image: own }), record("cx-transformation", { image: own })]));
    expect(list.map((s) => withServiceFallback(s, "en").image)).toEqual([own, own]);
  });

  it("does not touch a record it has no copy for", () => {
    const [other] = toServices([record("zz-new")]);
    expect(withServiceFallback(other, "en")).toEqual(other);
  });
});

describe("catalogue heading (Figma 636:18980)", () => {
  it("replaces only the exact stale CMS heading with the Figma wording", () => {
    expect(correctedCatalogueHeading("Eight services, one operating model")).toBe("Nine services, one operating model");
  });

  it.each([
    "Nine services, one operating model",
    "Eight services, one operating model.",
    "eight services, one operating model",
    "Ten services, one operating model",
    "ثمانية خدمات، نموذج تشغيل واحد",
    null,
  ])("keeps every other CMS heading: %s", (h) => {
    expect(correctedCatalogueHeading(h)).toBe(h);
  });
});

describe("catalogue intro (Figma 636:18982)", () => {
  const stale = "Infoline's service catalogue is built around eight modular services. Each can be delivered independently or combined into one operating model, with agreed measures, governance and accountability.";
  const figma = "Infoline's service catalogue is built around nine modular services. Each can be delivered independently or combined into one operating model, with agreed measures, governance and accountability.";

  it("replaces only the exact stale CMS intro with the exact Figma wording", () => {
    expect(correctedCatalogueIntro(stale)).toBe(figma);
  });

  it.each([
    figma,
    stale.replace("eight", "ten"),
    stale + " ",
    stale.replace("Infoline's", "Infoline’s"),
    "Our catalogue is built around eight modular services.",
    null,
  ])("keeps every other CMS intro: %s", (v) => {
    expect(correctedCatalogueIntro(v)).toBe(v);
  });
});
