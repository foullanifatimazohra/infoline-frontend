import type { Page } from "@playwright/test";
import { test, expect, waitForHydration } from "../support/fixtures";
import { dirFor, locales, messages } from "../support/messages";
import { expectedCaseStudies } from "../support/case-studies";
import { scrollElementTo } from "../support/motion";

/**
 * Case Studies are CMS content (shared stub: three records per language, one of
 * them carrying unfilled `[template]` placeholders, as the live CMS does today).
 * The page must show exactly what the CMS says: every populated field, nothing
 * for empty ones, nothing invented, and the approved layout at both sizes.
 */

const articles = (page: Page) => page.locator("main article");
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const locale of locales) {
  for (const width of [1440, 390]) {
    test.describe(`${locale} @${width}`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}/case-studies`);
        await waitForHydration(page);
        await expect(page.locator("html")).toHaveAttribute("dir", dirFor(locale));
      });

      test("one chapter per CMS record, in CMS order, with CMS titles and clients", async ({ page }) => {
        const exp = expectedCaseStudies(locale);
        await expect(articles(page)).toHaveCount(exp.titles.length);
        for (const [i, title] of exp.titles.entries()) {
          const article = articles(page).nth(i);
          await expect(article.locator("h2")).toHaveText(title);
          await expect(article).toHaveAttribute("id", `case-${String(i + 1).padStart(2, "0")}`);
          await expect(article).toContainText(exp.clients[i]);
        }
      });

      test("hero: CMS intro and only the real featured results (placeholders never shown)", async ({ page }) => {
        const exp = expectedCaseStudies(locale);
        const hero = page.locator("main > section").first();
        await expect(hero.getByText(exp.intro, { exact: true })).toBeVisible();
        const rows = hero.locator("ul > li");
        await expect(rows).toHaveCount(exp.movement.length);
        for (const [i, m] of exp.movement.entries()) {
          await expect(rows.nth(i)).toContainText(m.value);
          await expect(rows.nth(i)).toContainText(m.title);
        }
        // The page headline keeps its designed lead + accent structure.
        const t = messages[locale].CaseStudiesPage.hero;
        await expect(page.locator("main h1")).toContainText(t.titleLead);
        await expect(page.locator("main h1")).toContainText(t.titleAccent);
      });

      test("results: one card per CMS result, 4-up grid only from four results", async ({ page }) => {
        const exp = expectedCaseStudies(locale);
        for (const [i, count] of exp.resultsPerChapter.entries()) {
          const grid = articles(page).nth(i).locator("ul");
          await expect(grid.locator(":scope > li")).toHaveCount(count);
          await expect(grid).toHaveClass(count >= 4 ? /lg:grid-cols-4/ : /sm:grid-cols-3/);
        }
      });

      test("empty fields leave no block, no label and no placeholder text", async ({ page }) => {
        const labels = messages[locale].CaseStudiesPage.labels;
        // Stub record 3: no scale, no quote, template placeholders in the rest.
        const third = articles(page).nth(2);
        await expect(third).not.toContainText(labels.scale);
        await expect(third.locator("blockquote")).toHaveCount(0);
        // Record 1 has the full set.
        const first = articles(page).first();
        await expect(first).toContainText(labels.scale);
        await expect(first.locator("blockquote")).toHaveCount(1);
        await expect(first.locator("figcaption")).toContainText("A. Example");
        await expect(page.locator("main")).not.toContainText(/\[[^\]]*\]|undefined|null/);
        // Step headings count only what is shown.
        await expect(first.locator("h3")).toHaveText([
          `01 — ${labels.challenge}`,
          `02 — ${labels.approach}`,
          `03 — ${labels.results}`,
        ]);
      });

      test("a multi-line CMS approach becomes one paragraph per line", async ({ page }) => {
        const approach = articles(page).nth(1).locator("h3").nth(1).locator("xpath=..");
        await expect(approach.locator("p")).toHaveCount(2);
      });

      test("CMS hero image has no slot in the approved design: no chapter image renders", async ({ page }) => {
        await expect(articles(page).locator("img")).toHaveCount(0);
      });

      test("closing band comes from the Hub, with a working locale-aware link", async ({ page }) => {
        const exp = expectedCaseStudies(locale);
        const band = page.locator("main > section").last();
        await expect(band.getByRole("heading", { name: exp.cta.heading })).toBeVisible();
        await expect(band).toContainText(exp.cta.description);
        const link = band.getByRole("link", { name: exp.cta.label });
        await expect(link).toHaveAttribute("href", `/${locale}/contact`);
        expect(await link.getAttribute("href")).not.toMatch(/\/(en|ar)\/(en|ar)\//);
      });

      test("no horizontal overflow, no console errors", async ({ page, consoleErrors }) => {
        expect(await overflow(page)).toBe(0);
        expect(consoleErrors).toEqual([]);
      });
    });
  }
}

test("metadata description is the CMS hub intro", async ({ request }) => {
  for (const locale of locales) {
    const html = await (await request.get(`/${locale}/case-studies`)).text();
    const intro = expectedCaseStudies(locale).intro;
    expect(html).toContain(`<meta name="description" content="${intro}"`);
  }
});

test.describe("motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("chapters still reveal on scroll and counters land on the CMS values", async ({ page }) => {
    await page.goto("/en/case-studies");
    await waitForHydration(page);
    const exp = expectedCaseStudies("en");
    const second = articles(page).nth(1);
    await scrollElementTo(page, second.locator("h2"), 300);
    await expect(second.locator("h2")).toHaveCSS("opacity", "1");
    const firstFigure = second.locator("ul > li > div > span").first();
    await scrollElementTo(page, firstFigure, 300);
    await expect(firstFigure).toHaveText(exp.resultValues[exp.resultsPerChapter[0]]);
  });
});
