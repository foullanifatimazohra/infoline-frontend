import { test, expect, waitForHydration } from "../support/fixtures";
import { expectedIndustries } from "../support/industries";
import { expectedSolutions } from "../support/solutions";
import { scrollElementTo, scrollToY } from "../support/motion";

/**
 * Home › CMS-driven "What we do" (Solutions) and "Industries" rail. Records come
 * from the CMS stub in each language; their anchors must resolve to the rendered
 * Solutions / Industries sections. Run in both motion modes (reduced is the
 * project default; "no-preference" is opted in below).
 */
const rail = (page: import("@playwright/test").Page) => page.locator("ul:has(> li > a[aria-label*='—'])");
const capabilities = (page: import("@playwright/test").Page) =>
  page.locator("section:has(> div > ul > li a[href*='/solutions#cat-'])").locator("ul > li");

for (const motion of ["reduce", "no-preference"] as const) {
  test.describe(`motion: ${motion}`, () => {
    test.use({ reducedMotion: motion });

    for (const locale of ["en", "ar"] as const) {
      for (const width of [1440, 390]) {
        test(`${locale} @${width}: sections follow CMS records and anchors resolve`, async ({ page }) => {
          const sol = expectedSolutions(locale);
          const ind = expectedIndustries(locale);
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`/${locale}`);
          await waitForHydration(page);

          // What we do: one card per CMS solution, in CMS order, linking to its catalogue entry.
          const cards = capabilities(page);
          await expect(cards).toHaveCount(sol.titles.length);
          for (const [i, title] of sol.titles.entries()) {
            await expect(cards.nth(i).locator("h3")).toHaveText(title);
            await expect(cards.nth(i).locator("a")).toHaveAttribute("href", `/${locale}/solutions#cat-${encodeURIComponent(sol.slugs[i])}`);
          }

          // Industries rail: one card per CMS industry, anchors are the Industries page's section ids.
          const items = rail(page).locator(":scope > li");
          await expect(items).toHaveCount(ind.titles.length);
          for (const [i, slug] of ind.slugs.entries()) {
            await expect(items.nth(i).locator("a")).toHaveAttribute("href", `/${locale}/industries#sec-${encodeURIComponent(slug)}`);
          }

          // Scroll the whole page: no horizontal overflow at any point.
          const total = await page.evaluate(() => document.documentElement.scrollHeight);
          for (let y = 0; y < total; y += 700) {
            await scrollToY(page, y);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
          }
        });
      }

      test(`${locale}: every Home link resolves to a rendered section`, async ({ page }) => {
        const sol = expectedSolutions(locale);
        const ind = expectedIndustries(locale);
        await page.goto(`/${locale}/industries`);
        await waitForHydration(page);
        for (const slug of ind.slugs) await expect(page.locator(`[id="sec-${slug}"]`)).toHaveCount(1);
        await page.goto(`/${locale}/solutions`);
        await waitForHydration(page);
        for (const slug of sol.slugs) await expect(page.locator(`[id="cat-${slug}"]`).first()).toBeAttached();
      });
    }
  });
}

test("opening a rail card then following it lands on its sector section", async ({ page }) => {
  const ind = expectedIndustries("en");
  await page.goto("/en");
  await waitForHydration(page);
  await scrollElementTo(page, rail(page), 200);
  await rail(page).locator(":scope > li").nth(2).locator("a").click(); // first click opens
  await rail(page).locator(":scope > li").nth(2).locator("a").click(); // second follows
  await expect(page).toHaveURL(new RegExp(`/en/industries#sec-${ind.slugs[2]}$`));
  await expect(page.locator(`[id="sec-${ind.slugs[2]}"]`)).toHaveCount(1);
});
