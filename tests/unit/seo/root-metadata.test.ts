import { beforeEach, describe, expect, it, vi } from "vitest";

const social = vi.hoisted(() => vi.fn());
vi.mock("@/lib/social-image", () => ({ getDefaultSocialImageSafe: social }));
vi.mock("next-intl/server", () => ({
  getLocale: vi.fn(async () => currentLocale),
  getTranslations: vi.fn(async () => (k: string) => `T:${k}`),
}));
vi.mock("next-intl", () => ({ NextIntlClientProvider: () => null }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers({ host: "example.test" })) }));
vi.mock("next/font/google", () => ({ Tajawal: () => ({ variable: "t" }) }));
vi.mock("next/font/local", () => ({ default: () => ({ variable: "a" }) }));
vi.mock("@/app/[locale]/globals.css", () => ({}));
vi.mock("@/components/ui/cursor", () => ({ default: () => null }));
vi.mock("@/components/layout/header", () => ({ Header: () => null }));
vi.mock("@/components/layout/footer", () => ({ Footer: () => null }));
vi.mock("@/components/layout/header/theme", () => ({ HeaderThemeProvider: () => null }));
vi.mock("@/components/layout/header/locale-targets", () => ({ LocaleTargetsProvider: () => null }));
vi.mock("@/lib/site-settings", () => ({ getSiteSettingsSafe: vi.fn() }));

let currentLocale = "en";
const IMG = "https://cms.example.test/wp-content/uploads/share.jpg";

async function metadata() {
  const { generateMetadata } = await import("@/app/[locale]/layout");
  return generateMetadata();
}

describe("root generateMetadata", () => {
  beforeEach(() => {
    social.mockReset();
    currentLocale = "en";
  });

  it("uses the CMS default image for Open Graph and Twitter", async () => {
    social.mockResolvedValue(IMG);
    const m = await metadata();
    expect(m.openGraph).toMatchObject({ images: [{ url: IMG }] });
    expect(m.twitter).toMatchObject({ card: "summary_large_image", images: [IMG] });
  });

  it("emits no image and keeps everything else when the CMS has none", async () => {
    social.mockResolvedValue(null);
    const m = await metadata();
    expect(m.openGraph).not.toHaveProperty("images");
    expect(m.twitter).not.toHaveProperty("images");
    expect(m.title).toBe("T:title");
    expect(m.description).toBe("T:description");
    expect(m.robots).toEqual({ index: true, follow: true });
    expect(String(m.metadataBase)).toBe("https://example.test/");
    expect(m.openGraph).toMatchObject({ siteName: "Infoline", type: "website", locale: "en_US" });
    expect(m.twitter).toEqual({ card: "summary_large_image" });
    // Left out on purpose: Next then fills them from each page's own title and description.
    expect(m.openGraph).not.toHaveProperty("title");
    expect(m.openGraph).not.toHaveProperty("description");
  });

  it("keeps locale behaviour and canonical/hreflang for Arabic", async () => {
    social.mockResolvedValue(IMG);
    currentLocale = "ar";
    const m = await metadata();
    expect(m.openGraph).toMatchObject({ locale: "ar_OM", images: [{ url: IMG }] });
    expect(m.alternates).toEqual({
      canonical: "https://example.test/ar",
      languages: { en: "https://example.test/en", ar: "https://example.test/ar", "x-default": "https://example.test/en" },
    });
  });
});
