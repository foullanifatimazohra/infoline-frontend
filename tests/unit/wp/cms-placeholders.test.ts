import { describe, expect, it } from "vitest";
import { resolveServiceIcon, isKnownMismatchedSectorPhoto, isKnownPlaceholderMedia, isPlaceholderText, knownMismatchedArabicSectorPhoto } from "@/lib/cms-placeholders";
import { HOME_SERVICE_ORDER, APPROVED_SERVICE_ORDER, inApprovedOrderWhenUnset } from "@/lib/solutions";
import { sectorPhoto, withSectorFallback, withoutKnownMismatchedSectorPhotos } from "@/lib/industries";
import type { Solution } from "@/lib/wp/types";

describe("isPlaceholderText", () => {
  it.each(["AAA", "BBB", " ccc ", "ببب"])("%s is a placeholder", (v) => expect(isPlaceholderText(v)).toBe(true));
  it.each(["AA", "AAB", "Six sector groups", "ABC", "", null, "Infoline"])("%s is not", (v) => expect(isPlaceholderText(v)).toBe(false));
});

describe("isKnownPlaceholderMedia", () => {
  it("matches only the verified placeholder file, on any host", () => {
    expect(isKnownPlaceholderMedia("https://cms.infoline.om/wp-content/uploads/2026/09/Rectangle-108.png")).toBe(true);
    expect(isKnownPlaceholderMedia("http://127.0.0.1:3199/wp-content/uploads/2026/09/Rectangle-108.png")).toBe(true);
  });
  it.each([
    "https://cms.infoline.om/wp-content/uploads/2026/09/Rectangle-108-1.png",
    "https://cms.infoline.om/wp-content/uploads/2026/10/Rectangle-108.png",
    "https://cms.infoline.om/wp-content/uploads/2026/09/Rectangle-109-4.png",
    "https://cms.infoline.om/wp-content/uploads/2026/12/cx-operations.jpg",
    "",
    null,
  ])("%s is a real photo", (src) => expect(isKnownPlaceholderMedia(src)).toBe(false));
});

describe("service order per page (Figma)", () => {
  const rec = (slug: string): Solution => ({
    title: slug, uri: `/solutions/${slug}/`, icon: null, image: null, pillarLabel: null, family: null,
    headline: null, summary: null, menuOrder: null, problemStatement: null, services: [], cta: { label: null, url: null },
  });
  const live = ["hr-outsourcing", "technology-services", "workforce-management", "cx-operations"].map(rec);
  const slugs = (items: Solution[]) => items.map((i) => i.uri.split("/")[2]);

  it("Solutions: WFM before Technology before HR", () => {
    expect(slugs(inApprovedOrderWhenUnset(live, APPROVED_SERVICE_ORDER))).toEqual(["cx-operations", "workforce-management", "technology-services", "hr-outsourcing"]);
  });
  it("Home: Technology before HR before WFM", () => {
    expect(slugs(inApprovedOrderWhenUnset(live, HOME_SERVICE_ORDER))).toEqual(["cx-operations", "technology-services", "hr-outsourcing", "workforce-management"]);
  });
});

describe("sector photos", () => {
  const card = (id: string, src: string | null) => ({
    id, number: "01", title: id, headline: null, icon: null, summary: null, tags: [], cta: null,
    image: src ? { src, alt: "" } : null,
  });

  it("a CMS sector photo always wins, even when two sectors reuse it; the Figma photo only fills a missing one", () => {
    const shared = card("telecom-technology", "https://cms.example.test/wp-content/uploads/2026/09/Rectangle-109-4.png");
    expect(withSectorFallback(shared, "en").image?.src).toBe("https://cms.example.test/wp-content/uploads/2026/09/Rectangle-109-4.png");
    expect(withSectorFallback(card("telecom-technology", null), "en").image?.src).toBe("/assets/industries/sectors/telecom-technology.webp");
  });

  it("the Figma photo exists for the six sectors only", () => {
    expect(sectorPhoto("telecom-technology")?.src).toBe("/assets/industries/sectors/telecom-technology.webp");
    expect(sectorPhoto("real-estate-commercial-consumer-2")?.src).toBe("/assets/industries/sectors/real-estate-commercial-consumer.webp");
    expect(sectorPhoto("unknown")).toBeNull();
  });
});

describe("known mismatched sector photos (exact record + exact file)", () => {
  const CMS = "https://cms.infoline.om/wp-content/uploads/2026/09/";
  const card = (id: string, src: string | null) => ({
    id, number: "01", title: "T " + id, headline: null, icon: null, summary: null, tags: [], cta: null,
    image: src ? { src, alt: "" } : null,
  });

  it.each([
    ["telecom-technology", "Rectangle-109.png"],
    ["government-public-services", "Rectangle-109-1.png"],
    ["banking-insurance-fintech", "Rectangle-109-2.png"],
    ["banking-insurance-fintech-2", "Rectangle-109-2.png"],
    ["utilities-energy-environment", "Rectangle-109-3.png"],
    ["logistics-transport-tourism", "Rectangle-109-4.png"],
    ["real-estate-commercial-consumer", "Rectangle-109-4.png"],
  ])("%s with %s is replaced by its Figma photo", (id, file) => {
    const [out] = withoutKnownMismatchedSectorPhotos([card(id, CMS + file)]);
    expect(out.image).toBeNull();
    const filled = withSectorFallback(out, "en");
    expect(filled.image?.src).toBe(`/assets/industries/sectors/${id.replace(/-2$/, "")}.webp`);
    expect(filled.image?.alt).toBe("T " + id);
  });

  it("any other file on the same record wins, including another record's known file", () => {
    for (const file of ["Rectangle-109-5.png", "telecom-new.jpg", "Rectangle-109-4.png"]) {
      const [out] = withoutKnownMismatchedSectorPhotos([card("telecom-technology", CMS + file)]);
      expect(out.image?.src).toBe(CMS + file);
    }
  });

  it("the same file on an unrelated record, a different month or host path, or a stub is kept", () => {
    expect(isKnownMismatchedSectorPhoto("some-new-sector", CMS + "Rectangle-109.png")).toBe(false);
    expect(isKnownMismatchedSectorPhoto("telecom-technology", "https://cms.infoline.om/wp-content/uploads/2026/12/Rectangle-109.png")).toBe(false);
    expect(isKnownMismatchedSectorPhoto("telecom-technology", "http://127.0.0.1:3199/stub-media/industry.png")).toBe(false);
    expect(isKnownMismatchedSectorPhoto("telecom-technology", null)).toBe(false);
  });

  it("reuse alone never replaces a photo (two records sharing an unknown file keep it)", () => {
    const out = withoutKnownMismatchedSectorPhotos([card("telecom-technology", CMS + "shared.jpg"), card("government-public-services", CMS + "shared.jpg")]);
    expect(out.map((c) => c.image?.src)).toEqual([CMS + "shared.jpg", CMS + "shared.jpg"]);
  });
});

describe("Arabic DEMO sector photo (exact record + exact file)", () => {
  const CMS = "https://cms.infoline.om/wp-content/uploads/2026/09/";
  const card = (id: string, src: string | null) => ({
    id, number: "01", title: "T " + id, headline: null, icon: null, summary: null, tags: [], cta: null,
    image: src ? { src, alt: "" } : null,
  });

  it("telecom-2 carrying images.png shows the Figma Telecom & Technology photo, titled with the record", () => {
    const [out] = withoutKnownMismatchedSectorPhotos([card("telecom-2", CMS + "images.png")]);
    expect(out.image).toEqual({ src: "/assets/industries/sectors/telecom-technology.webp", alt: "T telecom-2" });
    expect(withSectorFallback(out, "ar").image?.src).toBe("/assets/industries/sectors/telecom-technology.webp");
  });

  it("healthcare-2 (same DEMO file, no Figma sector) and the government record are not mapped", () => {
    const out = withoutKnownMismatchedSectorPhotos([
      card("healthcare-2", CMS + "images.png"),
      card("government-public-authorities-2", CMS + "download-removebg-preview.png"),
    ]);
    expect(out.map((c) => c.image?.src)).toEqual([CMS + "images.png", CMS + "download-removebg-preview.png"]);
  });

  it("a later valid CMS photo on telecom-2, or images.png on another record, is kept", () => {
    expect(withoutKnownMismatchedSectorPhotos([card("telecom-2", "https://cms.infoline.om/wp-content/uploads/2026/12/telecom-ar.jpg")])[0].image?.src).toBe(
      "https://cms.infoline.om/wp-content/uploads/2026/12/telecom-ar.jpg",
    );
    expect(withoutKnownMismatchedSectorPhotos([card("some-new-record", CMS + "images.png")])[0].image?.src).toBe(CMS + "images.png");
    expect(knownMismatchedArabicSectorPhoto("telecom-2", "https://cms.infoline.om/wp-content/uploads/2026/12/images.png")).toBeNull();
    expect(knownMismatchedArabicSectorPhoto("telecom-2", null)).toBeNull();
  });
});

describe("resolveServiceIcon (Home What we do, Figma 636:22628)", () => {
  const shared = "https://cms.infoline.om/wp-content/uploads/2026/09/customer-service-02.png";
  const slugs = ["cx-operations","cx-transformation","quality-as-a-service","training-as-a-service","business-intelligence","technology-services","hr-outsourcing","workforce-management"];

  it("the shared headset upload is replaced by each record's own Figma icon (eight distinct assets)", () => {
    const icons = slugs.map((s) => resolveServiceIcon(s, shared));
    expect(icons).toEqual(slugs.map((s) => `/assets/home-1/services/${s}.svg`));
    expect(new Set(icons).size).toBe(8);
  });

  it("any other CMS icon is kept (future valid updates win), also on another host or path", () => {
    expect(resolveServiceIcon("hr-outsourcing", "https://cms.infoline.om/wp-content/uploads/2026/12/hr.svg")).toBe("https://cms.infoline.om/wp-content/uploads/2026/12/hr.svg");
    expect(resolveServiceIcon("hr-outsourcing", "https://cms.infoline.om/wp-content/uploads/2026/10/customer-service-02.png")).toBe("https://cms.infoline.om/wp-content/uploads/2026/10/customer-service-02.png");
  });

  it("unknown records, and records without an icon, are not given one", () => {
    expect(resolveServiceIcon("something-else", shared)).toBe(shared);
    expect(resolveServiceIcon("hr-outsourcing", null)).toBeNull();
  });
});
