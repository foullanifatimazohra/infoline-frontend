import { describe, expect, it, vi } from "vitest";
import { LEGAL_PAGES, loadLegalPage, selectLegalPage } from "@/lib/legal-pages";
import { WpRequestError, wpFetch } from "@/lib/wp/client";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";

vi.mock("@/lib/wp/client", async (orig) => ({
  ...(await orig<typeof import("@/lib/wp/client")>()),
  wpFetch: vi.fn(),
}));

const raw = {
  title: "Privacy Policy",
  content: '<h2 class="wp-block-heading">1. Intro</h2><p class="x">Body <a href="/contact">link</a></p><script>x()</script>',
  translation: { title: "سياسة الخصوصية", content: "<h2>١. مقدمة</h2><p>نص</p>" },
};

describe("selectLegalPage", () => {
  it("maps the English page and sanitizes its HTML", () => {
    const r = selectLegalPage(raw, "en");
    expect(r).toEqual({
      kind: "ok",
      page: { title: "Privacy Policy", html: '<h2>1. Intro</h2><p>Body <a href="/contact">link</a></p>' },
    });
  });

  it("selects the Arabic translation, not the English fields", () => {
    const r = selectLegalPage(raw, "ar");
    expect(r).toEqual({ kind: "ok", page: { title: "سياسة الخصوصية", html: "<h2>١. مقدمة</h2><p>نص</p>" } });
  });

  it.each([
    ["missing page", null, "en"],
    ["missing translation (no English fallback)", { ...raw, translation: null }, "ar"],
    ["empty Arabic content", { ...raw, translation: { title: "x", content: "<p> </p>" } }, "ar"],
    ["empty title", { ...raw, title: " " }, "en"],
    ["null content", { ...raw, content: null }, "en"],
  ] as const)("%s is missing", (_n, input, locale) => {
    expect(selectLegalPage(input, locale)).toEqual({ kind: "missing" });
  });
});

describe("loadLegalPage", () => {
  it("queries the English URI with the verified translation(language: AR) shape", async () => {
    vi.mocked(wpFetch).mockResolvedValue({ page: raw });
    await loadLegalPage("terms-and-conditions", "ar");
    const [query, vars] = vi.mocked(wpFetch).mock.calls[0];
    expect(vars).toEqual({ uri: "/terms-and-conditions" });
    expect(query).toContain("idType: URI");
    expect(query).toContain("translation(language: AR)");
  });

  it("resolves missing when the CMS has no page", async () => {
    vi.mocked(wpFetch).mockResolvedValue({ page: null });
    expect(await loadLegalPage("privacy-policy", "en")).toEqual({ kind: "missing" });
  });

  it("propagates CMS/GraphQL failures instead of treating them as missing", async () => {
    vi.mocked(wpFetch).mockRejectedValue(new WpRequestError("graphql", "boom"));
    await expect(loadLegalPage("privacy-policy", "en")).rejects.toMatchObject({ kind: "graphql" });
  });
});

describe("footer legal links", () => {
  it.each([
    ["en", en.Footer.legal],
    ["ar", ar.Footer.legal],
  ] as const)("%s links point at the legal routes", (_l, legal) => {
    expect(legal.map((l) => l.href)).toEqual(Object.values(LEGAL_PAGES));
  });
});
