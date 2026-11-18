import { describe, expect, it, vi } from "vitest";
import { getHomeSettings } from "@/lib/wp/api";
import {
  EMPTY_HOME_SETTINGS,
  loadHomeSettings,
  mapHomeSettings,
  toHomeSettings,
} from "@/lib/home-settings";
import { HOME_SETTINGS_FIXTURE } from "../../support/cms-stub/fixtures.mjs";
import { startCmsStub } from "../../support/cms-stub/harness";

const stub = startCmsStub();

const raw = {
  en: {
    hero: {
      headlineLead: "  Lead ",
      headlineAccent: "Accent",
      description: "Desc",
      image: { node: { sourceUrl: "https://cms.example.test/hero.jpg", altText: "media alt" } },
      imageAlt: "",
      primaryLabel: "Talk",
      primaryUrl: "/ar/contact",
      secondaryLabel: "Workshop",
      secondaryUrl: "https://example.com/book",
    },
    stats: [
      { value: "22", unit: "yrs", label: "Since 2004" },
      { value: "68", unit: "", label: "Clients" },
    ],
    clientsSection: { eyebrow: "E", title: "T", description: "D" },
    whatWeDoSection: { eyebrow: null, title: "WT", description: null },
    industriesSection: { eyebrow: "  ", title: null, description: null },
    partnersSection: { eyebrow: "P", title: "PT", description: "PD" },
  },
  ar: null,
};

describe("toHomeSettings (mapping)", () => {
  const { settings, issues } = toHomeSettings(raw.en);

  it("maps and trims hero copy, image and CTAs", () => {
    expect(settings.hero.headlineLead).toBe("Lead");
    expect(settings.hero.headlineAccent).toBe("Accent");
    expect(settings.hero.description).toBe("Desc");
    // `imageAlt` is empty, so the media's own alt text is used.
    expect(settings.hero.image).toEqual({ src: "https://cms.example.test/hero.jpg", alt: "media alt" });
    // internal CTA: locale prefix stripped (the i18n Link re-adds the page locale)
    expect(settings.hero.primaryCta).toEqual({ label: "Talk", href: "/contact" });
    expect(settings.hero.secondaryCta).toEqual({ label: "Workshop", href: "https://example.com/book" });
    expect(issues).toEqual([]);
  });

  it("maps stats in CMS order, with an optional unit", () => {
    expect(settings.stats).toEqual([
      { value: "22", unit: "yrs", label: "Since 2004" },
      { value: "68", unit: null, label: "Clients" },
    ]);
  });

  it("maps the four section headings; blank strings are null", () => {
    expect(settings.clients).toEqual({ eyebrow: "E", title: "T", description: "D" });
    expect(settings.whatWeDo).toEqual({ eyebrow: null, title: "WT", description: null });
    expect(settings.industries).toEqual({ eyebrow: null, title: null, description: null });
    expect(settings.partners.title).toBe("PT");
  });

  it("prefers the explicit imageAlt over the media alt", () => {
    const r = toHomeSettings({ hero: { ...raw.en.hero, imageAlt: "Explicit" } });
    expect(r.settings.hero.image?.alt).toBe("Explicit");
  });
});

describe("toHomeSettings (missing fields and invalid values)", () => {
  it("treats a null group as plain empty content, with no issues", () => {
    const r = toHomeSettings(null);
    expect(r.settings).toEqual(EMPTY_HOME_SETTINGS);
    expect(r.issues).toEqual([]);
  });

  it("reports a CTA label without URL and a URL without label as missing, and renders neither", () => {
    const r = toHomeSettings({
      hero: { primaryLabel: "Only label", secondaryUrl: "/contact" },
    });
    expect(r.settings.hero.primaryCta).toBeNull();
    expect(r.settings.hero.secondaryCta).toBeNull();
    expect(r.issues).toEqual([
      { field: "hero.primaryUrl", kind: "missing" },
      { field: "hero.secondaryLabel", kind: "missing" },
    ]);
  });

  it.each(["javascript:alert(1)", "//evil.example", "not a url", "ftp://example.com/x", "#", "/wp-admin/x"])(
    "rejects the invalid CTA URL %j",
    (url) => {
      const r = toHomeSettings({ hero: { primaryLabel: "Go", primaryUrl: url } });
      expect(r.settings.hero.primaryCta).toBeNull();
      expect(r.issues).toEqual([{ field: "hero.primaryUrl", kind: "invalid-url" }]);
    },
  );

  it.each(["/contact", "/contact#form", "#top", "mailto:hello@example.com", "tel:+96800000000", "https://example.com/a?b=1"])(
    "accepts the CTA URL %j",
    (url) => {
      expect(toHomeSettings({ hero: { primaryLabel: "Go", primaryUrl: url } }).settings.hero.primaryCta?.label).toBe("Go");
    },
  );

  it("drops stat rows that are incomplete and reports which field is missing; empty rows are ignored", () => {
    const r = toHomeSettings({
      stats: [{ value: "6M+", label: null }, { value: null, unit: null, label: null }, { value: null, label: "Orphan label" }, { value: "1", label: "ok" }],
    });
    expect(r.settings.stats).toEqual([{ value: "1", unit: null, label: "ok" }]);
    expect(r.issues).toEqual([
      { field: "stats[0].label", kind: "missing" },
      { field: "stats[2].value", kind: "missing" },
    ]);
  });

  it("drops a non-http image source and reports it", () => {
    const r = toHomeSettings({ hero: { image: { node: { sourceUrl: "data:image/png;base64,AAAA" } } } });
    expect(r.settings.hero.image).toBeNull();
    expect(r.issues).toEqual([{ field: "hero.image", kind: "invalid-image" }]);
  });
});

describe("mapHomeSettings (locale separation)", () => {
  const both = { en: raw.en, ar: { hero: { headlineLead: "عربي" }, stats: [{ value: "9", label: "تسعة" }] } };

  it("serves each language only its own group; Arabic never borrows English values", () => {
    const en = mapHomeSettings(both, "en");
    const ar = mapHomeSettings(both, "ar");
    expect(en.settings.hero.headlineLead).toBe("Lead");
    expect(ar.settings.hero.headlineLead).toBe("عربي");
    expect(ar.settings.hero.description).toBeNull();
    expect(ar.settings.hero.image).toBeNull();
    expect(ar.settings.clients.title).toBeNull();
    expect(ar.settings.stats).toEqual([{ value: "9", unit: null, label: "تسعة" }]);
  });

  it("status is empty when the language has no filled field, even if the other one does", () => {
    expect(mapHomeSettings({ en: raw.en, ar: null }, "ar").status).toBe("empty");
    expect(mapHomeSettings({ en: null, ar: null }, "en").status).toBe("empty");
    expect(mapHomeSettings(both, "en").status).toBe("ok");
  });
});

describe("loadHomeSettings (CMS failures)", () => {
  it("resolves status error with empty settings when the fetch rejects (never throws, never static)", async () => {
    const fetchSettings = vi.fn(async () => {
      throw new Error("boom");
    });
    const r = await loadHomeSettings("en", { fetchSettings });
    expect(r).toEqual({ status: "error", settings: EMPTY_HOME_SETTINGS, issues: [] });
  });

  it("distinguishes an error from empty content", async () => {
    const empty = await loadHomeSettings("en", { fetchSettings: async () => ({ en: null, ar: null }) });
    expect(empty.status).toBe("empty");
  });
});

describe("Home Settings against the CMS stub", () => {
  const load = (locale: "en" | "ar") => loadHomeSettings(locale);

  it("full: English and Arabic fixtures map completely, with no issues", async () => {
    stub.setScenario("ok");
    const en = await load("en");
    const ar = await load("ar");
    expect(en.status).toBe("ok");
    expect(en.issues).toEqual([]);
    expect(en.settings.hero.headlineLead).toBe(HOME_SETTINGS_FIXTURE.en.hero.headlineLead);
    expect(en.settings.hero.image?.src).toMatch(/home-hero\.webp$/);
    expect(en.settings.stats).toHaveLength(4);
    expect(en.settings.partners.title).toBe(HOME_SETTINGS_FIXTURE.en.partnersSection.title);
    expect(ar.status).toBe("ok");
    expect(ar.settings.hero.headlineLead).toBe(HOME_SETTINGS_FIXTURE.ar.heroAr.headlineLead);
    expect(ar.settings.hero.headlineLead).not.toBe(en.settings.hero.headlineLead);
    expect(ar.settings.stats.map((s) => s.label)).toEqual(HOME_SETTINGS_FIXTURE.ar.statsAr.map((s: { label: string }) => s.label));
    expect(ar.settings.industries.title).toBe(HOME_SETTINGS_FIXTURE.ar.industriesSectionAr.title);
  });

  it.each(["empty", "null-acf", "partial"])("%s: empty content, not an error, nothing invented", async (scenario) => {
    stub.setScenario(scenario);
    for (const locale of ["en", "ar"] as const) {
      const r = await load(locale);
      expect(r.status, `${scenario}/${locale}`).toBe("empty");
      expect(r.settings).toEqual(EMPTY_HOME_SETTINGS);
    }
  });

  it.each(["graphql-error", "no-data", "http-error", "malformed-json", "malformed-shape", "network-error"])(
    "%s: a CMS failure resolves status error",
    async (scenario) => {
      stub.setScenario(scenario);
      expect((await load("en")).status).toBe("error");
    },
  );

  it("follows content changes between requests (dynamic updates)", async () => {
    stub.setScenario("ok");
    expect((await load("en")).status).toBe("ok");
    stub.setScenario("empty");
    expect((await load("en")).status).toBe("empty");
    stub.setScenario("ok");
    expect((await load("en")).settings.hero.headlineAccent).toBe(HOME_SETTINGS_FIXTURE.en.hero.headlineAccent);
  });

  it("reads only the verified contract and issues no write", async () => {
    stub.setScenario("ok");
    await getHomeSettings();
    const [request] = stub.graphqlRequests();
    expect(request.operation).toBe("HomeSettings");
    expect(request.operationType).toBe("query");
    for (const field of ["homeSettings", "homePage", "homePageAr", "heroAr", "statsAr", "clientsSectionAr", "whatWeDoSectionAr", "industriesSectionAr", "partnersSectionAr"]) {
      expect(request.query).toContain(field);
    }
  });
});
