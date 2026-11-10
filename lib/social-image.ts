import { getDefaultSocialImage } from "@/lib/wp/api";

/**
 * Server-only access to the CMS default social image (Open Graph / Twitter
 * fallback). Same failure policy as site settings: any CMS failure resolves
 * `null`, and the caller then emits its existing metadata with no image; no
 * replacement URL is invented. The underlying fetch is cached by the Next data
 * cache, so metadata for every page shares one request.
 */
export async function getDefaultSocialImageSafe(): Promise<string | null> {
  try {
    return await getDefaultSocialImage();
  } catch {
    return null;
  }
}
