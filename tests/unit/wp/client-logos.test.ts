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
