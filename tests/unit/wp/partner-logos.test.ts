import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getClients = vi.fn();
vi.mock("@/lib/wp/api", () => ({ getClients: (l: string) => getClients(l) }));
import { getClientLogosSafe, getPartnerLogosSafe, parsePartnerRow, toClientLogos, toPartnerRows } from "@/lib/clients";

type Tr = { databaseId: number; language: string; logo: { src: string; alt: string } | null };
type Opts = { type?: string[]; row?: string[]; order?: number | null; alt?: string; tr?: Tr[] };
const rec = (id: number, name: string, src: string | null, o: Opts = {}) => ({
  id: `id${id}`, databaseId: id, slug: `s${id}`, name, logo: src ? { src, alt: o.alt ?? "" } : null,
  translations: o.tr ?? [], menuOrder: o.order ?? null, clientTypes: o.type ?? ["client"], rows: o.row ?? [],
});
const partner = (id: number, row: string[] | undefined, o: Opts = {}) =>
  rec(id, `P${id}`, `https://cms/p${id}.png`, { ...o, type: ["partner"], row });

beforeEach(() => {
  getClients.mockReset();
});

describe("classification (never by company name)", () => {
  const all = [
    rec(1, "Microsoft", "https://cms/1.png", { type: ["client"] }),
    rec(2, "Microsoft Partner", "https://cms/2.png", { type: ["partner"], row: ["1"] }),
    rec(3, "Unclassified", "https://cms/3.png", { type: [] }),
    rec(4, "Both", "https://cms/4.png", { type: ["client", "partner"], row: ["2"] }),
  ];

  it("clients are only records classified client", () => {
    expect(toClientLogos(all).map((l) => l.id)).toEqual(["1", "4"]);
  });

  it("partners are only records classified partner (a name containing 'partner' proves nothing)", () => {
    const rows = toPartnerRows(all);
    expect([...rows.rowOne, ...rows.rowTwo].map((l) => l.id).sort()).toEqual(["2", "4"]);
  });

  it("unclassified records appear nowhere", () => {
    const rows = toPartnerRows(all);
    expect([...toClientLogos(all), ...rows.rowOne, ...rows.rowTwo].map((l) => l.id)).not.toContain("3");
  });
});

describe("menuOrder", () => {
  it("orders clients by menuOrder ascending, not list order; ties keep CMS order; null counts as 0", () => {
    const out = toClientLogos([
      rec(1, "A", "https://cms/1.png", { order: 5 }),
      rec(2, "B", "https://cms/2.png", { order: 1 }),
      rec(3, "C", "https://cms/3.png"),
      rec(4, "D", "https://cms/4.png", { order: 0 }),
    ]);
    expect(out.map((l) => l.id)).toEqual(["3", "4", "2", "1"]);
  });

  it("orders partners by menuOrder inside each row", () => {
    const rows = toPartnerRows([
      partner(1, ["1"], { order: 3 }), partner(2, ["2"], { order: 2 }),
      partner(3, ["1"], { order: 1 }), partner(4, ["2"], { order: 9 }),
    ]);
    expect(rows.rowOne.map((l) => l.id)).toEqual(["3", "1"]);
    expect(rows.rowTwo.map((l) => l.id)).toEqual(["2", "4"]);
  });
});

describe("row assignment", () => {
  it.each([
    [["1"], 1], [["2"], 2], [[" 2 "], 2], [["Row 1"], 1], [["row-2"], 2],
    [[], null], [["3"], null], [["0"], null], [["both"], null], [["12"], null],
  ] as const)("%j -> %s", (input, expected) => {
    expect(parsePartnerRow([...input])).toBe(expected);
  });

  it("splits by row", () => {
    const rows = toPartnerRows([partner(1, ["2"]), partner(2, ["1"]), partner(3, ["2"])]);
    expect(rows.rowOne.map((l) => l.id)).toEqual(["2"]);
    expect(rows.rowTwo.map((l) => l.id)).toEqual(["1", "3"]);
  });

  describe("partners without a valid row (Content Team issue, never inferred)", () => {
    afterEach(() => vi.restoreAllMocks());

    it("only valid row assignments are shown; missing or invalid rows are not placed anywhere", () => {
      vi.spyOn(console, "warn").mockImplementation(() => {});
      const rows = toPartnerRows([
        partner(1, ["1"]), partner(2, undefined), partner(3, ["9"]), partner(4, ["2"]), partner(5, [""]), partner(6, ["row 2"]),
      ]);
      expect(rows.rowOne.map((l) => l.id)).toEqual(["1"]);
      expect(rows.rowTwo.map((l) => l.id)).toEqual(["4", "6"]);
    });

    it("does not rebalance: correctly assigned records keep their row even when unassigned partners exist", () => {
      vi.spyOn(console, "warn").mockImplementation(() => {});
      const rows = toPartnerRows([partner(1, ["1"]), partner(2, ["1"]), partner(3, ["1"]), partner(4, undefined), partner(5, undefined)]);
      expect(rows.rowOne.map((l) => l.id)).toEqual(["1", "2", "3"]);
      expect(rows.rowTwo).toEqual([]);
    });

    it("an all-unassigned list renders nothing", () => {
      vi.spyOn(console, "warn").mockImplementation(() => {});
      expect(toPartnerRows([partner(1, undefined), partner(2, ["x"])])).toEqual({ rowOne: [], rowTwo: [] });
    });

    it("reports each unassigned partner once for the Content Team", () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      toPartnerRows([partner(71, undefined), partner(72, ["7"])]);
      toPartnerRows([partner(71, undefined), partner(72, ["7"])]);
      const messages = warn.mock.calls.map((c) => String(c[0]));
      expect(messages).toHaveLength(2);
      expect(messages[0]).toContain("P71");
      expect(messages[0]).toContain("Content Team");
    });

    it("the unassigned record does not disturb menuOrder inside a row", () => {
      vi.spyOn(console, "warn").mockImplementation(() => {});
      const rows = toPartnerRows([partner(1, ["1"], { order: 3 }), partner(2, undefined, { order: 1 }), partner(3, ["1"], { order: 2 })]);
      expect(rows.rowOne.map((l) => l.id)).toEqual(["3", "1"]);
    });
  });

  it("dynamic counts: one partner on row two only, and 30 partners", () => {
    expect(toPartnerRows([partner(1, ["2"])])).toEqual({
      rowOne: [], rowTwo: [{ id: "1", src: "https://cms/p1.png", alt: "P1" }],
    });
    const many = toPartnerRows(Array.from({ length: 30 }, (_, i) => partner(i + 1, [i % 3 ? "1" : "2"])));
    expect(many.rowOne.length + many.rowTwo.length).toBe(30);
  });
});

describe("EN/AR mapping, Polylang links and missing media", () => {
  const en = { databaseId: 1, language: "EN", logo: { src: "https://cms/en.png", alt: "English alt" } };

  it("Arabic partner prefers its own media", () => {
    const r = toPartnerRows([rec(9, "شريك", "https://cms/ar.png", { type: ["partner"], row: ["1"], tr: [en] })], "ar");
    expect(r.rowOne.map((l) => l.src)).toEqual(["https://cms/ar.png"]);
  });

  it("Arabic partner without media uses the linked English media and keeps its own Arabic alt", () => {
    const r = toPartnerRows([rec(9, "شريك", null, { type: ["partner"], row: ["2"], tr: [en] })], "ar");
    expect(r.rowTwo).toEqual([{ id: "9", src: "https://cms/en.png", alt: "شريك" }]);
  });

  it("missing Polylang link: no media and no name matching, so the partner is skipped", () => {
    // An English partner with the same name exists, but it is not a linked translation.
    const r = toPartnerRows([rec(9, "شريك", null, { type: ["partner"], row: ["1"] })], "ar");
    expect(r).toEqual({ rowOne: [], rowTwo: [] });
  });

  it("missing logo media never produces an entry", () => {
    expect(toPartnerRows([rec(1, "NoLogo", null, { type: ["partner"], row: ["1"] })])).toEqual({ rowOne: [], rowTwo: [] });
  });

  it("English requests never use the translation fallback", () => {
    expect(toPartnerRows([rec(9, "X", null, { type: ["partner"], row: ["1"], tr: [en] })], "en")).toEqual({ rowOne: [], rowTwo: [] });
  });

  it("true duplicates collapse (same record id)", () => {
    expect(toPartnerRows([partner(1, ["1"]), partner(1, ["1"])]).rowOne).toHaveLength(1);
  });
});

describe("loaders: empty is distinct from error; no static fallback", () => {
  it("ok", async () => {
    getClients.mockResolvedValue([partner(1, ["1"])]);
    const r = await getPartnerLogosSafe("ar");
    expect(getClients).toHaveBeenCalledWith("ar");
    expect(r.status).toBe("ok");
  });

  it("empty: CMS answered with clients only", async () => {
    getClients.mockResolvedValue([rec(1, "A", "https://cms/a.png")]);
    expect(await getPartnerLogosSafe("en")).toEqual({ status: "empty", rows: { rowOne: [], rowTwo: [] } });
    expect((await getClientLogosSafe("en")).status).toBe("ok");
  });

  it("empty: CMS answered with nothing", async () => {
    getClients.mockResolvedValue([]);
    expect((await getPartnerLogosSafe("en")).status).toBe("empty");
  });

  it("error: a CMS failure resolves error with no rows, not static records", async () => {
    getClients.mockRejectedValue(new Error("down"));
    expect(await getPartnerLogosSafe("en")).toEqual({ status: "error", rows: { rowOne: [], rowTwo: [] } });
    expect((await getClientLogosSafe("en")).status).toBe("error");
  });
});
