import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadCareersPage, mapCareersPage, toCareersPage } from "@/lib/careers-page";
import type { RawCareersLanguage, RawCareersPage } from "@/lib/wp/api";
import { CAREERS_PAGE_FIXTURE } from "../../support/cms-stub/fixtures.mjs";
import { startCmsStub } from "../../support/cms-stub/harness";
import * as api from "@/lib/wp/api";

const HOST = "https://cms.example.test";
const img = (path: string, over: Record<string, unknown> = {}) => ({
  node: { sourceUrl: `${HOST}${path}`, mediaItemUrl: `${HOST}${path}`, altText: "Alt", mimeType: "image/jpeg", ...over },
});

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", `${HOST}/graphql`);
});

const filled: RawCareersLanguage = {
  hero: { eyebrow: "E", title: "T", description: "<p>D &amp; more</p>", image: img("/h.jpg") },
  capability: {
    heading: "Cap",
    intro: "CI",
    items: [
      { title: "80%+", description: "Omanisation" },
      { title: "9", description: null },
      { title: null, description: "orphan caption" },
      { title: null, description: null },
    ],
  },
  whyJoin: {
    heading: "Why",
    intro: "WI",
    benefits: [
      { benefitTitle: "Growth", benefitDescription: "Clear paths", icon: img("/i.svg", { mimeType: "image/svg+xml" }) },
      { benefitTitle: "No icon", benefitDescription: null, icon: null },
      { benefitTitle: null, benefitDescription: "orphan", icon: null },
      { benefitTitle: null, benefitDescription: null, icon: null },
    ],
  },
  traits: { heading: "Traits", intro: "TI", items: [{ title: "Service", description: "d" }, { title: null, description: "orphan" }, { title: null, description: null }] },
  closingCta: { heading: "H", description: "Desc", primaryLabel: "Apply", primaryUrl: "/contact", secondaryLabel: "Roles", secondaryUrl: "#vacancies" },
};

describe("toCareersPage", () => {
  it("maps all five groups", () => {
    const { content: c, issues } = toCareersPage(filled);
    expect(c.hero).toMatchObject({ eyebrow: "E", title: "T", description: "D & more" }); // HTML is dropped, never rendered
    expect(c.hero.image).toEqual({ src: `${HOST}/h.jpg`, alt: "Alt" });
    expect(c.capability.items).toEqual([{ value: "80%+", label: "Omanisation" }]); // title = figure, description = caption
    expect(c.whyJoin.benefits.map((b) => [b.title, b.description, Boolean(b.icon)])).toEqual([
      ["Growth", "Clear paths", true],
      ["No icon", null, false],
    ]);
    expect(c.traits.items).toEqual([{ title: "Service", description: "d" }]);
    expect(c.closingCta.primary).toEqual({ label: "Apply", href: "/contact" });
    expect(c.closingCta.secondary).toEqual({ label: "Roles", href: "#vacancies" });
    expect(issues).toEqual(
      expect.arrayContaining([
        { field: "capability.items.description[1]", kind: "missing" },
        { field: "capability.items.title[2]", kind: "missing" },
        { field: "whyJoin.benefits[1].icon", kind: "missing" },
        { field: "whyJoin.benefits[2].benefitTitle", kind: "missing" },
        { field: "traits.items[1].title", kind: "missing" },
      ]),
    );
    expect(issues.some((i) => i.field.includes("[3]"))).toBe(false); // a fully empty row is just empty
  });

  it("treats null groups and empty strings as empty, not as an error", () => {
    expect(toCareersPage(null).issues).toEqual([]);
    const { content, issues } = toCareersPage({ hero: { eyebrow: "  ", title: "", description: null }, capability: { items: [] }, whyJoin: { benefits: null } });
    expect(content.hero).toEqual({ eyebrow: null, title: null, description: null, image: null });
    expect(content.capability.items).toEqual([]);
    expect(content.whyJoin.benefits).toEqual([]);
    expect(issues).toEqual([]);
  });

  describe("media", () => {
    const hero = (image: unknown) => toCareersPage({ hero: { image } as never });
    it("reports an image that is not usable instead of rendering it", () => {
      for (const bad of [
        img("/x.jpg", { mimeType: "application/pdf" }),
        { node: { sourceUrl: "javascript:alert(1)", mimeType: null } },
        { node: { sourceUrl: "https://other-host.example/x.jpg", mimeType: "image/jpeg" } }, // next/image would refuse it
        { node: { sourceUrl: "/relative.jpg" } },
      ]) {
        const { content, issues } = hero(bad);
        expect(content.hero.image).toBeNull();
        expect(issues).toEqual([{ field: "hero.image", kind: "invalid-image" }]);
      }
    });
    it("an empty media field is empty, not invalid", () => {
      for (const empty of [null, { node: null }, { node: { sourceUrl: " " } }]) expect(hero(empty).issues).toEqual([]);
    });
    it("a benefit with an unusable icon keeps its card and reports the icon once", () => {
      const r = toCareersPage({ whyJoin: { benefits: [{ benefitTitle: "T", icon: img("/i.pdf", { mimeType: "application/pdf" }) }] } });
      expect(r.content.whyJoin.benefits).toEqual([{ title: "T", description: null, icon: null }]);
      expect(r.issues).toEqual([{ field: "whyJoin.benefits[0].icon", kind: "invalid-image" }]);
    });
    it("fails closed when no CMS endpoint is configured", () => {
      vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", "");
      expect(hero(img("/p.jpg")).content.hero.image).toBeNull();
    });
  });

  describe("closing CTA", () => {
    const cta = (c: Record<string, string | null>) => toCareersPage({ closingCta: c }).content.closingCta;
    it("needs a label and a usable URL", () => {
      const r = toCareersPage({ closingCta: { primaryLabel: "Go", primaryUrl: null, secondaryLabel: null, secondaryUrl: "/x" } });
      expect(r.content.closingCta.primary).toBeNull();
      expect(r.content.closingCta.secondary).toBeNull();
      expect(r.issues).toEqual([
        { field: "closingCta.primaryUrl", kind: "missing" },
        { field: "closingCta.secondaryLabel", kind: "missing" },
      ]);
    });
    it.each(["#", "javascript:alert(1)", "//evil.example", "not a url", "/wp-admin/x"])("rejects %s", (url) => {
      const r = toCareersPage({ closingCta: { primaryLabel: "Go", primaryUrl: url } });
      expect(r.content.closingCta.primary).toBeNull();
      expect(r.issues).toEqual([{ field: "closingCta.primaryUrl", kind: "invalid-url" }]);
    });
    it("keeps internal, external, mailto and anchor targets", () => {
      expect(cta({ primaryLabel: "a", primaryUrl: "/en/contact" }).primary?.href).toBe("/contact");
      expect(cta({ primaryLabel: "a", primaryUrl: "https://example.com/apply" }).primary?.href).toBe("https://example.com/apply");
      expect(cta({ primaryLabel: "a", primaryUrl: "mailto:hr@example.com" }).primary?.href).toBe("mailto:hr@example.com");
      expect(cta({ primaryLabel: "a", primaryUrl: "#vacancies" }).primary?.href).toBe("#vacancies");
    });
  });
});

describe("mapCareersPage", () => {
  const raw: RawCareersPage = { en: { hero: { title: "English title" } }, ar: { hero: { title: "عنوان" } } };
  it("keeps the languages apart", () => {
    expect(mapCareersPage(raw, "en").content.hero.title).toBe("English title");
    expect(mapCareersPage(raw, "ar").content.hero.title).toBe("عنوان");
  });
  it("never borrows English for an empty Arabic group", () => {
    const r = mapCareersPage({ en: filled, ar: null }, "ar");
    expect(r.status).toBe("empty");
    expect(JSON.stringify(r.content)).not.toContain("Why");
  });
  it("is empty when nothing is filled and ok when anything is", () => {
    expect(mapCareersPage({ en: null, ar: null }, "en").status).toBe("empty");
    expect(mapCareersPage({ en: { hero: { eyebrow: " " } }, ar: null }, "en").status).toBe("empty");
    expect(mapCareersPage({ en: { closingCta: { description: "x" } }, ar: null }, "en").status).toBe("ok");
    expect(mapCareersPage({ en: { whyJoin: { benefits: [{ benefitTitle: "B" }] } }, ar: null }, "en").status).toBe("ok");
  });
});

describe("loadCareersPage", () => {
  it("reports a CMS failure as error (and logs it), not as empty", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await loadCareersPage("en", { fetchCareersPage: () => Promise.reject(new Error("down")) });
    expect(r.status).toBe("error");
    expect(r.content.hero.title).toBeNull();
    expect(r.content.capability.items).toEqual([]);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});

describe("against the CMS stub", () => {
  const stub = startCmsStub();
  const read = async (variant: string, locale: "en" | "ar") => {
    stub.setScenario(variant);
    vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", stub.url);
    const raw = await api.getCareersPage();
    // The fixture media live on the stub's fixed e2e origin, which is also what the e2e build's
    // image host is; the read above used this file's ephemeral port.
    vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", "http://127.0.0.1:3199/graphql");
    return mapCareersPage(raw, locale);
  };

  it("maps the full fixture in both languages from their own groups", async () => {
    for (const locale of ["en", "ar"] as const) {
      const r = await read("ok", locale);
      expect(r.status).toBe("ok");
      const group = locale === "en" ? CAREERS_PAGE_FIXTURE.en : CAREERS_PAGE_FIXTURE.ar;
      const hero = locale === "en" ? (group as { hero: { title: string } }).hero : (group as { heroAr: { title: string } }).heroAr;
      expect(r.content.hero.title).toBe(hero.title);
      expect(r.content.capability.items).toHaveLength(3);
      expect(r.content.whyJoin.benefits).toHaveLength(4);
      expect(r.content.whyJoin.benefits.every((b) => b.icon)).toBe(true);
      expect(r.content.traits.items).toHaveLength(6);
      expect(r.content.closingCta.primary?.href).toBe("/contact");
      expect(r.content.closingCta.secondary?.href).toBe("#vacancies");
      expect(r.issues).toEqual([]);
    }
  });

  it("the Arabic fixture holds Arabic copy and the English one does not", async () => {
    const en = await read("ok", "en");
    const ar = await read("ok", "ar");
    expect(/[؀-ۿ]/.test(JSON.stringify(en.content))).toBe(false);
    expect(/[؀-ۿ]/.test(ar.content.hero.title ?? "")).toBe(true);
    expect(/[؀-ۿ]/.test(ar.content.closingCta.heading ?? "")).toBe(true);
  });

  it.each(["empty", "null-acf", "partial"])("the %s state is empty content, not an error", async (variant) => {
    for (const locale of ["en", "ar"] as const) {
      const r = await read(variant, locale);
      expect(r.status).toBe("empty");
      expect(r.issues).toEqual([]);
    }
  });
});
