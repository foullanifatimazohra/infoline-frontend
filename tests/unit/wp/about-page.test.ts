import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadAboutPage, mapAboutPage, toAboutPage, toBiography } from "@/lib/about-page";
import type { RawAboutLanguage, RawAboutPage } from "@/lib/wp/api";
import { ABOUT_PAGE_FIXTURE } from "../../support/cms-stub/fixtures.mjs";
import { startCmsStub } from "../../support/cms-stub/harness";
import * as api from "@/lib/wp/api";

const HOST = "https://cms.example.test";
const img = (path: string, over: Record<string, unknown> = {}) => ({
  node: { sourceUrl: `${HOST}${path}`, mediaItemUrl: `${HOST}${path}`, altText: "Alt", mimeType: "image/jpeg", ...over },
});

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", `${HOST}/graphql`);
});

const filled: RawAboutLanguage = {
  hero: { eyebrow: "E", title: "T", description: "D", poster: img("/p.jpg"), video: img("/v.mp4", { mimeType: "video/mp4" }) },
  whoWeAre: { heading: "Who", body: "<p>One</p><p>Two &amp; three</p>", highlights: [{ text: "H1" }, { text: " " }], image: img("/w.jpg") },
  accountability: { heading: "A", intro: "I", items: [{ title: "Pill", description: "d" }, { title: null, description: "orphan" }, { title: null, description: null }] },
  scale: { heading: "S", description: "SD", items: [{ value: "68", label: "Clients" }, { value: "7", label: null }, { value: null, label: null }] },
  credentials: { heading: "C", description: "CD", items: [{ title: "ISO", issuer: "BSI", description: null, logo: img("/iso.svg", { mimeType: "image/svg+xml" }) }, { title: "No logo", issuer: null, description: null, logo: null }] },
  vision: { heading: "V", statement: "St", pillars: [{ title: "Mission", description: "Do it" }] },
  capability: { heading: "Cap", intro: "CI", items: [{ title: "80%+", description: "Omanisation" }, { title: "9", description: null }] },
  leadership: { heading: "L", intro: "LI", members: [{ name: "Ann", role: "CEO", bio: "bio", photo: img("/a.jpg") }, { name: null, role: "Orphan", bio: null, photo: null }, { name: "Bob", role: null, bio: null, photo: null }] },
  closingCta: { heading: "H", description: "Desc", primaryLabel: "Talk", primaryUrl: "/contact", secondaryLabel: "Docs", secondaryUrl: "https://example.com/x" },
};

describe("toAboutPage", () => {
  it("maps every section", () => {
    const { content: c, issues } = toAboutPage(filled);
    expect(c.hero).toMatchObject({ eyebrow: "E", title: "T", description: "D" });
    expect(c.hero.poster).toEqual({ src: `${HOST}/p.jpg`, alt: "Alt" });
    expect(c.hero.video).toEqual({ src: `${HOST}/v.mp4`, type: "video/mp4" });
    expect(c.whoWeAre.paragraphs).toEqual(["One", "Two & three"]); // HTML is dropped, never rendered
    expect(c.whoWeAre.highlights).toEqual(["H1"]);
    expect(c.accountability.items).toEqual([{ title: "Pill", description: "d" }]);
    expect(c.scale.items).toEqual([{ value: "68", label: "Clients" }]);
    expect(c.credentials.items.map((i) => [i.title, Boolean(i.logo)])).toEqual([["ISO", true], ["No logo", false]]);
    expect(c.vision.pillars).toEqual([{ title: "Mission", description: "Do it" }]);
    expect(c.capability.items).toEqual([{ value: "80%+", label: "Omanisation" }]); // title = figure, description = caption
    expect(c.leadership.members.map((m) => m.name)).toEqual(["Ann", "Bob"]);
    expect(c.closingCta.primary).toEqual({ label: "Talk", href: "/contact" });
    expect(c.closingCta.secondary).toEqual({ label: "Docs", href: "https://example.com/x" });
    expect(issues).toEqual(
      expect.arrayContaining([
        { field: "accountability.items[1].title", kind: "missing" },
        { field: "scale.items.label[1]", kind: "missing" },
        { field: "credentials.items[1].logo", kind: "missing" },
        { field: "capability.items.description[1]", kind: "missing" },
        { field: "leadership.members[1].name", kind: "missing" },
        { field: "leadership.members[2].photo", kind: "missing" },
      ]),
    );
  });

  it("reads Leadership group and hideSection when the CMS sends them", () => {
    const row = (name: string, group: string[] | string | null) => ({ name, group, photo: img("/a.jpg") });
    const { content, issues } = toAboutPage({
      leadership: { hideSection: true, members: [row("A", ["board"]), row("B", "CEO"), row("C", ["other"])] },
    });
    expect(content.leadership.hidden).toBe(true);
    expect(content.leadership.members.map((m) => m.group)).toEqual(["board", "ceo", undefined]);
    expect(issues).toEqual([{ field: "leadership.members[2].group", kind: "missing" }]);
    for (const hideSection of [false, null, undefined]) {
      expect(toAboutPage({ leadership: { hideSection } }).content.leadership.hidden).toBeUndefined();
    }
  });

  it("treats null groups and empty strings as empty, not as an error", () => {
    expect(toAboutPage(null).issues).toEqual([]);
    const { content, issues } = toAboutPage({ hero: { eyebrow: "  ", title: "", description: null }, scale: { items: [] } });
    expect(content.hero).toEqual({ eyebrow: null, title: null, description: null, poster: null, video: null });
    expect(content.scale.items).toEqual([]);
    expect(issues).toEqual([]);
  });

  describe("media", () => {
    const hero = (poster: unknown, video: unknown) => toAboutPage({ hero: { poster, video } as never });
    it("reports an image that is not usable instead of rendering it", () => {
      for (const bad of [
        img("/x.jpg", { mimeType: "application/pdf" }),
        { node: { sourceUrl: "javascript:alert(1)", mimeType: null } },
        { node: { sourceUrl: "https://other-host.example/x.jpg", mimeType: "image/jpeg" } }, // next/image would refuse it
        { node: { sourceUrl: "/relative.jpg" } },
      ]) {
        const { content, issues } = hero(bad, null);
        expect(content.hero.poster).toBeNull();
        expect(issues).toEqual([{ field: "hero.poster", kind: "invalid-image" }]);
      }
    });
    it("an empty media field is empty, not invalid", () => {
      for (const empty of [null, { node: null }, { node: { sourceUrl: " " } }]) {
        expect(hero(empty, empty).issues).toEqual([]);
      }
    });
    it("accepts a video by mime type or extension and rejects the rest", () => {
      expect(hero(null, img("/v.webm", { mimeType: null })).content.hero.video?.src).toBe(`${HOST}/v.webm`);
      expect(hero(null, img("/v", { mimeType: "video/mp4" })).content.hero.video?.src).toBe(`${HOST}/v`);
      for (const bad of [img("/v.mp4", { mimeType: "image/png" }), img("/v.pdf", { mimeType: null }), { node: { sourceUrl: "ftp://x/v.mp4" } }]) {
        const { content, issues } = hero(null, bad);
        expect(content.hero.video).toBeNull();
        expect(issues).toEqual([{ field: "hero.video", kind: "invalid-video" }]);
      }
    });
    it("fails closed when no CMS endpoint is configured", () => {
      vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", "");
      expect(hero(img("/p.jpg"), null).content.hero.poster).toBeNull();
    });
  });

  describe("closing CTA", () => {
    const cta = (c: Record<string, string | null>) => toAboutPage({ closingCta: c }).content.closingCta;
    it("needs a label and a usable URL", () => {
      const r = toAboutPage({ closingCta: { primaryLabel: "Go", primaryUrl: null, secondaryLabel: null, secondaryUrl: "/x" } });
      expect(r.content.closingCta.primary).toBeNull();
      expect(r.content.closingCta.secondary).toBeNull();
      expect(r.issues).toEqual([
        { field: "closingCta.primaryUrl", kind: "missing" },
        { field: "closingCta.secondaryLabel", kind: "missing" },
      ]);
    });
    it.each(["#", "javascript:alert(1)", "//evil.example", "not a url", "/wp-admin/x"])("rejects %s", (url) => {
      const r = toAboutPage({ closingCta: { primaryLabel: "Go", primaryUrl: url } });
      expect(r.content.closingCta.primary).toBeNull();
      expect(r.issues).toEqual([{ field: "closingCta.primaryUrl", kind: "invalid-url" }]);
    });
    it("keeps internal, external, mailto and anchor targets", () => {
      expect(cta({ primaryLabel: "a", primaryUrl: "/en/contact" }).primary?.href).toBe("/contact");
      expect(cta({ primaryLabel: "a", primaryUrl: "mailto:hi@example.com" }).primary?.href).toBe("mailto:hi@example.com");
      expect(cta({ primaryLabel: "a", primaryUrl: "#top" }).primary?.href).toBe("#top");
    });
  });
});

describe("mapAboutPage", () => {
  const raw: RawAboutPage = { en: { hero: { title: "English title" } }, ar: { hero: { title: "عنوان" } } };
  it("keeps the languages apart", () => {
    expect(mapAboutPage(raw, "en").content.hero.title).toBe("English title");
    expect(mapAboutPage(raw, "ar").content.hero.title).toBe("عنوان");
  });
  it("never borrows English for an empty Arabic group", () => {
    const r = mapAboutPage({ en: filled, ar: null }, "ar");
    expect(r.status).toBe("empty");
    expect(JSON.stringify(r.content)).not.toContain("Who");
  });
  it("is empty when nothing is filled and ok when anything is", () => {
    expect(mapAboutPage({ en: null, ar: null }, "en").status).toBe("empty");
    expect(mapAboutPage({ en: { hero: { eyebrow: " " } }, ar: null }, "en").status).toBe("empty");
    expect(mapAboutPage({ en: { closingCta: { description: "x" } }, ar: null }, "en").status).toBe("ok");
  });
});

describe("loadAboutPage", () => {
  it("reports a CMS failure as error (and logs it), not as empty", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await loadAboutPage("en", { fetchAbout: () => Promise.reject(new Error("down")) });
    expect(r.status).toBe("error");
    expect(r.content.hero.title).toBeNull();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});

describe("against the CMS stub", () => {
  const stub = startCmsStub();
  const read = async (variant: string, locale: "en" | "ar") => {
    stub.setScenario(variant);
    return mapAboutPage(await api.getAboutPage(), locale);
  };

  it("maps the full fixture in both languages from their own groups", async () => {
    for (const locale of ["en", "ar"] as const) {
      const r = await read("ok", locale);
      expect(r.status).toBe("ok");
      const group = locale === "en" ? ABOUT_PAGE_FIXTURE.en : ABOUT_PAGE_FIXTURE.ar;
      const heading = locale === "en" ? (group as { accountability: { heading: string } }).accountability.heading : (group as { accountabilityAr: { heading: string } }).accountabilityAr.heading;
      expect(r.content.accountability.heading).toBe(heading);
      expect(r.content.leadership.members).toHaveLength(10);
      expect(r.content.hero.video?.type).toBe("video/webm");
    }
  });

  it.each(["empty", "null-acf", "partial"])("the %s state is empty content, not an error", async (variant) => {
    for (const locale of ["en", "ar"] as const) {
      const r = await read(variant, locale);
      expect(r.status).toBe("empty");
      expect(r.issues).toEqual([]);
    }
  });
});

describe("toBiography", () => {
  const p = (text: string) => ({ type: "paragraph", text });

  it("keeps paragraph and list boundaries from WYSIWYG HTML", () => {
    const html = "<p>First &amp; second.</p>\n<p>Third<br />line&#8217;s end</p>\n<ul>\n<li>One</li>\n<li><p>Two <strong>bold</strong></p></li>\n</ul><ol><li>Three</li></ol><p>Last</p>";
    expect(toBiography(html)).toEqual([
      p("First & second."),
      p("Third"),
      p("line’s end"),
      { type: "list", items: ["One", "Two bold"] },
      { type: "list", items: ["Three"] },
      p("Last"),
    ]);
  });

  it("splits plain text on line breaks", () => {
    expect(toBiography("First line\r\n\r\n  Second line ")).toEqual([p("First line"), p("Second line")]);
  });

  it("treats input as untrusted: no markup or script body survives", () => {
    const out = toBiography('<p onclick="x()">Hi<script>alert(1)</script><img src=x onerror=alert(1)><!-- note --></p>');
    expect(out).toEqual([p("Hi")]);
    // Escaped markup stays literal text (rendered by React as text), decoded once.
    expect(toBiography("<p>&lt;b&gt; &amp;lt;</p>")).toEqual([p("<b> &lt;")]);
  });

  it("is null when there is no text", () => {
    for (const value of [null, undefined, "", "  ", "<p>&nbsp;</p><ul><li></li></ul>"]) expect(toBiography(value)).toBeNull();
  });
});
