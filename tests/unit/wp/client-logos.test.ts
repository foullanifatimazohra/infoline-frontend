import { beforeEach, describe, expect, it, vi } from "vitest";

const getClients = vi.fn();
vi.mock("@/lib/wp/api", () => ({ getClients: (l: string) => getClients(l) }));
import { getClientLogosSafe, toClientLogos } from "@/lib/clients";

const rec = (id: number, name: string, src: string | null, alt = "") => ({
  id: `id${id}`, databaseId: id, slug: `s${id}`, name, logo: src ? { src, alt } : null,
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
