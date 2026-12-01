import { beforeEach, describe, expect, it, vi } from "vitest";

const getClients = vi.fn();
vi.mock("@/lib/wp/api", () => ({ getClients: (l: string) => getClients(l) }));
import { getClientLogosSafe, toClientLogos } from "@/lib/clients";

type Tr = { databaseId: number; language: string; logo: { src: string; alt: string } | null };
const rec = (id: number, name: string, src: string | null, alt = "", translations: Tr[] = []) => ({
  id: `id${id}`, databaseId: id, slug: `s${id}`, name, logo: src ? { src, alt } : null, translations,
  menuOrder: null as number | null, clientTypes: ["client"], rows: [] as string[],
});

beforeEach(() => {
  getClients.mockReset();
});

describe("toClientLogos", () => {
  it("keeps CMS order and falls back to the record title for alt text", () => {
    const out = toClientLogos([rec(2, "B", "https://cms/b.png", "Bee"), rec(1, "A", "https://cms/a.png")]);
    expect(out.map((l) => l.alt)).toEqual(["Bee", "A"]);
    expect(out.map((l) => l.src)).toEqual(["https://cms/b.png", "https://cms/a.png"]);
  });

  it("skips records without media (no broken images, no substitutes)", () => {
    expect(toClientLogos([rec(1, "سونكس", null), rec(2, "سونت", null)])).toEqual([]);
  });

  it("drops only true duplicates; same-name records with different logos stay", () => {
    const out = toClientLogos([
      rec(1, "Asyad", "https://cms/a1.png"),
      rec(2, "Asyad", "https://cms/a2.png"),
      rec(3, "asyad ", "https://cms/a1.png"), // same name + same file as #1
      rec(1, "Asyad", "https://cms/a1.png"), // same record id
    ]);
    expect(out.map((l) => l.src)).toEqual(["https://cms/a1.png", "https://cms/a2.png"]);
  });
});

describe("toClientLogos — Arabic logo fallback through verified Polylang translations", () => {
  const enLogo = { databaseId: 1, language: "EN", logo: { src: "https://cms/en.png", alt: "English alt text" } };

  it("prefers the Arabic record's own logo", () => {
    const out = toClientLogos([rec(9, "سونكس", "https://cms/ar.png", "", [enLogo])], "ar");
    expect(out.map((l) => l.src)).toEqual(["https://cms/ar.png"]);
  });

  it("falls back to the English logo of the SAME record (Polylang translation) and keeps Arabic alt text", () => {
    const out = toClientLogos([rec(9, "سونكس", null, "", [enLogo])], "ar");
    expect(out).toEqual([{ id: "9", src: "https://cms/en.png", alt: "سونكس" }]);
  });

  it("never borrows English alt text", () => {
    const out = toClientLogos([rec(9, "سونكس", null, "", [enLogo])], "ar");
    expect(out[0].alt).not.toMatch(/English/);
  });

  it("ignores translations in other languages or without media", () => {
    const out = toClientLogos(
      [rec(9, "سونكس", null, "", [{ databaseId: 2, language: "FR", logo: { src: "https://cms/fr.png", alt: "" } }, { ...enLogo, logo: null }])],
      "ar",
    );
    expect(out).toEqual([]);
  });

  it("never matches by name: a same-name English record without a Polylang link gives nothing", () => {
    // The English record exists and has a logo, but is not a translation of the Arabic one.
    const out = toClientLogos([rec(9, "Sonx", null, "", [])], "ar");
    expect(out).toEqual([]);
  });

  it("does not apply the fallback to English requests", () => {
    expect(toClientLogos([rec(9, "Sonx", null, "", [enLogo])], "en")).toEqual([]);
  });
});

describe("getClientLogosSafe", () => {
  it("passes the locale through and reports ok", async () => {
    getClients.mockResolvedValue([rec(1, "A", "https://cms/a.png")]);
    const r = await getClientLogosSafe("ar");
    expect(getClients).toHaveBeenCalledWith("ar");
    expect(r.status).toBe("ok");
  });
  it("reports empty for no records or only media-less records", async () => {
    getClients.mockResolvedValue([]);
    expect((await getClientLogosSafe("en")).status).toBe("empty");
    getClients.mockResolvedValue([rec(1, "x", null)]);
    expect((await getClientLogosSafe("ar")).status).toBe("empty");
  });
  it("reports error (no logos, no throw) when the CMS fails", async () => {
    getClients.mockRejectedValue(new Error("boom"));
    expect(await getClientLogosSafe("en")).toEqual({ status: "error", logos: [] });
  });
});

describe("toClientLogos — Figma originals replace known low-resolution CMS uploads", () => {
  const up = (f: string) => `https://cms.infoline.om/wp-content/uploads/2026/09/${f}`;

  it("swaps only the verified low-res upload; name and order stay the CMS's; alt describes the Figma image", () => {
    const out = toClientLogos([
      rec(9709, "Sultanate Of Oman Ministry of Health", up("Ministry-of-Health-Oman.png"), "MoH alt"),
      rec(10002, "Other Client", up("Other.png")),
    ]);
    expect(out).toEqual([
      { id: "9709", src: "/assets/clients/moh.svg", alt: "Ministry of Health" },
      { id: "10002", src: up("Other.png"), alt: "Other Client" },
    ]);
  });

  it("a new CMS upload for the same record is not overridden (CMS stays authoritative)", () => {
    const better = up("Ministry-of-Health-Oman-1200w.png");
    expect(toClientLogos([rec(9709, "MoH", better)])[0].src).toBe(better);
  });

  it("maps all ten known uploads to distinct Figma assets", () => {
    const files = ["Ministry-of-Health-Oman", "Telecommunications-Regulatory-Authority", "Asyad", "Telecommunications-Regulatory-Authority-1", "Asyad-1", "div", "Asyad-2", "Asyad-3", "Asyad-4", "Asyad-5"];
    const out = toClientLogos(files.map((f, i) => rec(100 + i, `n${i}`, up(`${f}.png`))));
    expect(new Set(out.map((l) => l.src)).size).toBe(10);
    out.forEach((l) => expect(l.src).toMatch(/^\/assets\/clients\//));
  });
});

describe("toClientLogos — temporary exclusion of the eight misclassified partners", () => {
  const up = (f: string) => `https://cms.infoline.om/wp-content/uploads/2026/09/${f}`;
  const eight: [number, string, string][] = [
    [9743, "Ducont", "Ducont.png"], [9741, "Dubai Technologies", "Dubai-Technologies.png"],
    [9739, "Dion", "Dion.png"], [9737, "CX", "CX.png"], [9735, "Avaya", "Avaya.png"],
    [9733, "Aspect", "Aspect.png"], [9731, "konnect-Insights.", "Konnect-Insights.png"],
    [9729, "Asyad", "Elevatus.png"],
  ];

  it("drops exactly those eight (id + known file) and keeps real clients", () => {
    const out = toClientLogos([
      ...eight.map(([id, n, f]) => rec(id, n, up(f))),
      rec(9709, "Ministry of Health", up("Ministry-of-Health-Oman.png")),
    ]);
    expect(out.map((l) => l.src)).toEqual(["/assets/clients/moh.svg"]);
  });

  it("is not name-based: another record named Asyad / Dion is kept", () => {
    const out = toClientLogos([rec(9999, "Dion", up("Dion-new.png")), rec(9998, "Asyad", up("Elevatus.png"))]);
    expect(out).toHaveLength(2);
  });

  it("a corrected record is not overridden (new logo file, or reclassified as partner)", () => {
    expect(toClientLogos([rec(9743, "Ducont", up("Ducont-hires.png"))])).toHaveLength(1);
    const asPartner = { ...rec(9743, "Ducont", up("Ducont.png")), clientTypes: ["partner"] };
    expect(toClientLogos([asPartner])).toEqual([]); // still not a client (CMS says partner)
  });

  it("a new client record is supported", () => {
    expect(toClientLogos([rec(10001, "New Ministry", up("New-Ministry.png"))]).map((l) => l.alt)).toEqual(["New Ministry"]);
  });

  it("does not touch Partners", async () => {
    const p = { ...rec(9743, "Ducont", up("Ducont.png")), clientTypes: ["partner"], rows: ["1"] };
    const { toPartnerRows } = await import("@/lib/clients");
    expect(toPartnerRows([p]).rowOne).toHaveLength(1);
  });
});

it("swapped logos get an alt that matches the image, not a wrong CMS title", () => {
  const f = "https://cms.infoline.om/wp-content/uploads/2026/09/Asyad-5.png";
  expect(toClientLogos([rec(9727, "Asyad", f)])[0].alt).toBe("Public Authority for Consumer Protection");
});
