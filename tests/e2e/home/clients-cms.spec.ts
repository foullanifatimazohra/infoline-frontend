import { test, expect, waitForHydration } from "../support/fixtures";
import { scrollElementTo } from "../support/motion";

/**
 * CMS-driven client logos: Home (static row), Solutions and Industries
 * (marquee). Served by the CMS stub, whose Client record carries a title and a
 * featured image in both languages. Logos must come from CMS media, keep a
 * meaningful accessible name, never overflow, and the marquee must move only
 * when motion is allowed.
 */
const pages = [
  { name: "home", path: "", section: "section:has(> ul li img)" },
  { name: "solutions", path: "/solutions", section: "section:has(ul.flex.w-max)" },
  { name: "industries", path: "/industries", section: "section:has(ul.flex.w-max)" },
] as const;

for (const locale of ["en", "ar"] as const) {
  for (const width of [1440, 390]) {
    for (const p of pages) {
      test(`${p.name} ${locale} @${width}: CMS logos render without overflow or broken images`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}${p.path}`);
        await waitForHydration(page);
        const section = page.locator(p.section).last();
        await expect(section).toHaveCount(1);
        await scrollElementTo(page, section, 80);
        const imgs = section.locator("img:not([aria-hidden=true])");
        await expect(imgs.first()).toBeVisible();
        for (const img of await imgs.all()) {
          await expect(img).toHaveAttribute("alt", /\S/); // never empty: alt or CMS title fallback
          expect(await img.getAttribute("src")).toMatch(/\/_next\/image|\/media\//); // CMS media, not /assets/clients
          await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      });
    }
  }
}

const marqueeX = (page: import("@playwright/test").Page) =>
  page.locator("ul.flex.w-max").first().evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

test.describe("marquee motion", () => {
  test.describe("motion allowed", () => {
    test.use({ reducedMotion: "no-preference" });
    test("the track moves", async ({ page }) => {
      await page.goto("/en/solutions");
      await waitForHydration(page);
      await scrollElementTo(page, page.locator("ul.flex.w-max").first(), 200);
      const a = await marqueeX(page);
      await expect.poll(async () => (await marqueeX(page)) !== a, { timeout: 5000 }).toBe(true);
    });
  });
  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    test("the track stands still", async ({ page }) => {
      await page.goto("/en/solutions");
      await waitForHydration(page);
      await scrollElementTo(page, page.locator("ul.flex.w-max").first(), 200);
      const a = await marqueeX(page);
      await page.waitForTimeout(800);
      expect(await marqueeX(page)).toBe(a);
    });
  });
});
