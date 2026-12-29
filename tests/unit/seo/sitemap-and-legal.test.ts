import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/insights-sitemap", () => ({ loadPublishedInsights: vi.fn(async () => []) }));
const legal = vi.hoisted(() => vi.fn());
let currentLocale = "en";
vi.mock("next-intl/server", () => ({ getLocale: vi.fn(async () => currentLocale) }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers({ host: "example.test" })) }));
vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("@/components/sections/legal/legal-page", () => ({ default: () => null }));
vi.mock("@/lib/legal-pages", async (original) => ({ ...(await original<typeof import("@/lib/legal-pages")>()), loadLegalPage: legal }));

describe("sitemap", () => {
  it("lists both legal pages with EN/AR alternates, and keeps existing routes", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    const entries = await sitemap();
    for (const path of ["/privacy-policy", "/terms-and-conditions"]) {
      const entry = entries.find((e) => e.url.endsWith(`/en${path}`));
      expect(entry, path).toBeDefined();
      expect(Object.keys(entry!.alternates!.languages!).sort()).toEqual(["ar", "en"]);
      expect(entry!.alternates!.languages!.ar).toMatch(new RegExp(`/ar${path}$`));
    }
    expect(entries.some((e) => e.url.endsWith("/en/about"))).toBe(true);
    expect(entries.some((e) => e.url.endsWith("/en/insights"))).toBe(true);
  });
});

describe.each([
  ["privacy-policy", "@/app/[locale]/(site)/privacy-policy/page"],
  ["terms-and-conditions", "@/app/[locale]/(site)/terms-and-conditions/page"],
])("%s canonical + hreflang", (slug, modulePath) => {
  beforeEach(() => legal.mockResolvedValue({ kind: "ok", page: { title: "Legal", html: "<p>x</p>" } }));

  it.each(["en", "ar"])("is a real per-locale URL on the frontend origin (%s)", async (locale) => {
    currentLocale = locale;
    const { generateMetadata } = await import(/* @vite-ignore */ modulePath);
    const m = await generateMetadata();
    expect(m.alternates).toEqual({
      canonical: `https://example.test/${locale}/${slug}`,
      languages: {
        en: `https://example.test/en/${slug}`,
        ar: `https://example.test/ar/${slug}`,
        "x-default": `https://example.test/en/${slug}`,
      },
    });
  });
});
