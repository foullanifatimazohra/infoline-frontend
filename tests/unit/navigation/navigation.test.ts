import { describe, expect, it, vi } from "vitest";
import {
  MENU_LOCATION,
  NAVIGATION_MENU,
  buildMenuTree,
  loadNavigation,
  resolveMenuTarget,
  toFooterColumns,
  type RawMenuItem,
} from "@/lib/navigation";
import { WpRequestError, wpFetch } from "@/lib/wp/client";

vi.mock("@/lib/wp/client", async (orig) => ({
  ...(await orig<typeof import("@/lib/wp/client")>()),
  wpFetch: vi.fn(),
}));

const item = (
  databaseId: number,
  parent: number | null,
  order: number,
  label: string | null,
  url: string | null,
): RawMenuItem => ({ databaseId, parentDatabaseId: parent, order, label, url, path: url });

describe("resolveMenuTarget", () => {
  it("keeps internal paths locale-free and never doubles a prefix", () => {
    expect(resolveMenuTarget("/about")).toEqual({ kind: "internal", href: "/about" });
    expect(resolveMenuTarget("/ar/about")).toEqual({ kind: "internal", href: "/about" });
    expect(resolveMenuTarget("/en/about?x=1")).toEqual({ kind: "internal", href: "/about?x=1" });
    expect(resolveMenuTarget("/en")).toEqual({ kind: "internal", href: "/" });
    expect(resolveMenuTarget("/arabic-news")).toEqual({ kind: "internal", href: "/arabic-news" });
    expect(resolveMenuTarget("/contact?route=vendor")).toEqual({
      kind: "internal",
      href: "/contact?route=vendor",
    });
  });

  it("turns absolute URLs on our own hosts into internal paths (never the WP admin domain)", () => {
    expect(resolveMenuTarget("https://cms.example.test/about", ["cms.example.test"])).toEqual({
      kind: "internal",
      href: "/about",
    });
    expect(resolveMenuTarget("https://cms.example.test/wp-admin/post.php", ["cms.example.test"])).toEqual({
      kind: "none",
    });
    expect(resolveMenuTarget("/wp-content/uploads/a.pdf")).toEqual({ kind: "none" });
  });

  it("opens other sites in a new tab and keeps mailto/tel in place", () => {
    expect(resolveMenuTarget("https://example.org/x")).toEqual({
      kind: "external",
      href: "https://example.org/x",
      newTab: true,
    });
    expect(resolveMenuTarget("mailto:a@b.om")).toEqual({ kind: "external", href: "mailto:a@b.om", newTab: false });
    expect(resolveMenuTarget("tel:+96824162626")).toEqual({
      kind: "external",
      href: "tel:+96824162626",
      newTab: false,
    });
  });

  it("preserves real same-page anchors and neutralises placeholders and invalid values", () => {
    expect(resolveMenuTarget("#team")).toEqual({ kind: "anchor", href: "#team" });
    for (const bad of ["#", "", "   ", null, undefined, "about", "javascript:alert(1)", "//evil.test", "ht tp://x"]) {
      expect(resolveMenuTarget(bad as string | null | undefined)).toEqual({ kind: "none" });
    }
  });
});

describe("buildMenuTree", () => {
  it("orders by CMS order and nests children under their parent", () => {
    const tree = buildMenuTree([
      item(3, 1, 3, "Child B", "/b"),
      item(2, 1, 2, "Child A", "/a"),
      item(4, null, 4, "Second", "/s"),
      item(1, null, 1, "First", "#"),
    ]);
    expect(tree.map((n) => n.label)).toEqual(["First", "Second"]);
    expect(tree[0].children.map((n) => n.label)).toEqual(["Child A", "Child B"]);
    expect(tree[0].target).toEqual({ kind: "none" });
  });

  it("does not assume a count, drops unlabeled items, promotes orphans and survives cycles", () => {
    const tree = buildMenuTree([
      item(1, null, 1, "  ", "/blank"),
      item(2, 99, 2, "Orphan", "/o"),
      item(3, 4, 3, "Loop A", "/x"),
      item(4, 3, 4, "Loop B", "/y"),
      ...Array.from({ length: 30 }, (_, i) => item(100 + i, null, 10 + i, `Item ${i}`, `/i${i}`)),
    ]);
    const labels = tree.map((n) => n.label);
    expect(labels).toContain("Orphan");
    expect(labels).not.toContain("");
    expect(labels.filter((l) => l.startsWith("Item"))).toHaveLength(30);
    expect(labels.some((l) => l.startsWith("Loop"))).toBe(false);
  });

  it("falls back to `path` only when `url` is empty", () => {
    const [n] = buildMenuTree([{ databaseId: 1, order: 1, label: "A", url: "", path: "/about" }]);
    expect(n.target).toEqual({ kind: "internal", href: "/about" });
  });

  it("maps footer groups to columns", () => {
    const cols = toFooterColumns(buildMenuTree([item(1, null, 1, "Company", "#"), item(2, 1, 2, "About", "/about")]));
    expect(cols).toHaveLength(1);
    expect(cols[0].title).toBe("Company");
    expect(cols[0].links.map((l) => l.label)).toEqual(["About"]);
  });

  it("corrects only the exact stale column title \"Get in Touch\" (Figma 636:22757), keeping target and links", () => {
    const tree = buildMenuTree([
      item(1, null, 1, "Get in Touch", "/contact"),
      item(2, 1, 2, "Partnership inquiry", "/contact?route=partnership"),
      item(3, null, 2, "Get in Touch Today", "#"),
      item(4, null, 3, "Get in touch", "#"),
    ]);
    const cols = toFooterColumns(tree);
    expect(cols.map((c) => c.title)).toEqual(["Get in touch", "Get in Touch Today", "Get in touch"]);
    expect(cols[0].target).toEqual(tree[0].target);
    expect(cols[0].links.map((l) => l.label)).toEqual(["Partnership enquiry"]);
    expect(cols[0].links[0].target).toEqual(tree[0].children[0].target);
  });

  it("corrects \"Partnership inquiry\" only inside the Get in touch column and only for the exact label (Figma 636:19287)", () => {
    const tree = buildMenuTree([
      item(1, null, 1, "Get in Touch", "#"),
      item(2, 1, 2, "Partnership inquiry", "/contact"),
      item(3, 1, 3, "Partnership inquiry form", "/contact"),
      item(4, null, 2, "Company", "#"),
      item(5, 4, 2, "Partnership inquiry", "/about"),
    ]);
    const cols = toFooterColumns(tree);
    expect(cols[0].links.map((l) => l.label)).toEqual(["Partnership enquiry", "Partnership inquiry form"]);
    expect(cols[1].links.map((l) => l.label)).toEqual(["Partnership inquiry"]);
    // Already-correct CMS content is left alone.
    expect(toFooterColumns(buildMenuTree([item(1, null, 1, "Get in touch", "#"), item(2, 1, 2, "Partnership enquiry", "/contact")]))[0].links[0].label).toBe("Partnership enquiry");
  });
});

describe("loadNavigation", () => {
  const nodes = (rows: RawMenuItem[]) => ({ menuItems: { nodes: rows } });

  it("queries each menu by its own language location", async () => {
    vi.mocked(wpFetch).mockReset().mockResolvedValue(nodes([item(1, null, 1, "X", "/x")]));
    await loadNavigation("ar");
    const calls = vi.mocked(wpFetch).mock.calls;
    expect(calls.map((c) => (c[1] as { location: string }).location).sort()).toEqual(
      [MENU_LOCATION.header.ar, MENU_LOCATION.footer.ar, MENU_LOCATION.legal.ar].sort(),
    );
    expect(MENU_LOCATION.header.ar).toBe("HEADER___AR");
    expect(calls[0][0]).toBe(NAVIGATION_MENU);
  });

  it("reports empty (Content Team gap) distinctly from a technical failure", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(wpFetch).mockReset().mockImplementation(async (_q, vars) => {
      const location = (vars as { location: string }).location;
      if (location.startsWith("HEADER")) return nodes([]);
      if (location.startsWith("FOOTER")) throw new WpRequestError("timeout", "slow");
      return nodes([item(1, null, 1, "Privacy policy", "/privacy-policy")]);
    });
    const nav = await loadNavigation("en");
    expect(nav.header).toEqual({ status: "empty", items: [] });
    expect(nav.footer).toEqual({ status: "error", items: [] });
    expect(nav.legal.status).toBe("ok");
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0][0])).toContain("timeout");
  });

  it("never throws and invents nothing when every request fails (no static fallback)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(wpFetch).mockReset().mockRejectedValue(new Error("down"));
    expect(await loadNavigation("en")).toEqual({
      header: { status: "error", items: [] },
      footer: { status: "error", items: [] },
      legal: { status: "error", items: [] },
    });
  });

  it("does not mix English records into Arabic: an empty AR menu stays empty", async () => {
    vi.mocked(wpFetch).mockReset().mockImplementation(async (_q, vars) => {
      const location = (vars as { location: string }).location;
      return nodes(location.endsWith("___AR") ? [] : [item(1, null, 1, "English", "/x")]);
    });
    const nav = await loadNavigation("ar");
    expect(nav.header.status).toBe("empty");
    expect(JSON.stringify(nav)).not.toContain("English");
  });
});

describe("hidden pages", () => {
  it("drops menu items that point to Case Studies, in either URL form", async () => {
    const { buildMenuTree: build } = await import("@/lib/menu-model");
    const item = (databaseId: number, url: string) => ({ databaseId, parentDatabaseId: null, order: databaseId, label: url, url });
    const tree = build([item(1, "/about"), item(2, "/case-studies"), item(3, "/ar/case-studies/"), item(4, "/case-studies#x")]);
    expect(tree.map((n) => n.label)).toEqual(["/about"]);
  });
});
