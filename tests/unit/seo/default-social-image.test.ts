import { beforeEach, describe, expect, it, vi } from "vitest";
import { normalizeDefaultSocialImage } from "@/lib/wp/normalize";
import { getDefaultSocialImageSafe } from "@/lib/social-image";
import { getDefaultSocialImage } from "@/lib/wp/api";
import { WpRequestError, wpFetch } from "@/lib/wp/client";

vi.mock("@/lib/wp/client", async (orig) => ({
  ...(await orig<typeof import("@/lib/wp/client")>()),
  wpFetch: vi.fn(),
}));

const raw = (defaultImage: unknown) => ({ seo: { openGraph: { defaultImage } } }) as never;
const URL_OK = "https://cms.example.test/wp-content/uploads/share.jpg";

describe("normalizeDefaultSocialImage", () => {
  it("maps seo.openGraph.defaultImage.sourceUrl", () => {
    expect(normalizeDefaultSocialImage(raw({ sourceUrl: URL_OK }))).toBe(URL_OK);
  });

  it("returns null when the CMS has no default image", () => {
    expect(normalizeDefaultSocialImage(null)).toBeNull();
    expect(normalizeDefaultSocialImage({ seo: null })).toBeNull();
    expect(normalizeDefaultSocialImage({ seo: { openGraph: null } })).toBeNull();
    expect(normalizeDefaultSocialImage(raw(null))).toBeNull();
    expect(normalizeDefaultSocialImage(raw({ sourceUrl: null }))).toBeNull();
    expect(normalizeDefaultSocialImage(raw({ sourceUrl: "  " }))).toBeNull();
  });

  it("rejects relative, non-http(s) and malformed URLs", () => {
    for (const bad of ["/wp-content/uploads/x.jpg", "not a url", "javascript:alert(1)", "data:image/png;base64,AA", "ftp://a.test/x.jpg"]) {
      expect(normalizeDefaultSocialImage(raw({ sourceUrl: bad })), bad).toBeNull();
    }
  });
});

describe("getDefaultSocialImage / getDefaultSocialImageSafe", () => {
  beforeEach(() => {
    vi.mocked(wpFetch).mockReset();
  });

  it("asks the CMS for the verified field, cached, with a seo root check", async () => {
    vi.mocked(wpFetch).mockResolvedValue({ seo: { openGraph: { defaultImage: { sourceUrl: URL_OK } } } });
    await expect(getDefaultSocialImage()).resolves.toBe(URL_OK);
    const [query, , revalidate, opts] = vi.mocked(wpFetch).mock.calls[0];
    expect(query).toContain("seo");
    expect(query).toContain("openGraph");
    expect(query).toContain("defaultImage");
    expect(query).toContain("sourceUrl");
    expect(revalidate).toBeGreaterThan(0);
    expect(opts).toEqual({ roots: ["seo"] });
  });

  it("resolves null on a CMS failure instead of throwing", async () => {
    vi.mocked(wpFetch).mockImplementation(async () => {
      throw new WpRequestError("timeout", "slow");
    });
    await expect(getDefaultSocialImageSafe()).resolves.toBeNull();
  });

  it("resolves null for an invalid URL", async () => {
    vi.mocked(wpFetch).mockResolvedValue({ seo: { openGraph: { defaultImage: { sourceUrl: "/x.jpg" } } } });
    await expect(getDefaultSocialImageSafe()).resolves.toBeNull();
  });
});
