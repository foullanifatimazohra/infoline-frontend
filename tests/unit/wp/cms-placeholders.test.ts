import { describe, expect, it } from "vitest";
import { isKnownPlaceholderMedia, isPlaceholderText } from "@/lib/cms-placeholders";
import { HOME_SERVICE_ORDER, APPROVED_SERVICE_ORDER, inApprovedOrderWhenUnset } from "@/lib/solutions";
import { sectorPhoto, withSectorFallback } from "@/lib/industries";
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
