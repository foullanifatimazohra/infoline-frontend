import type { Page } from "@playwright/test";
import { test, expect, waitForHydration } from "../support/fixtures";
import { dirFor, locales, messages } from "../support/messages";
import { expectedCaseStudies } from "../support/case-studies";
import { scrollElementTo } from "../support/motion";
import { CASE_STUDIES_VISIBLE } from "../../../lib/routes";

test.skip(!CASE_STUDIES_VISIBLE, "Case Studies are hidden until approved (lib/routes.ts)");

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
        // The page headline is the hub lead + accent (two typographic runs), not locale copy.
        await expect(page.locator("main h1")).toContainText(exp.headline[0]);
        await expect(page.locator("main h1")).toContainText(exp.headline[1]);
        const t = messages[locale].CaseStudiesPage.hero;
        await expect(page.locator("main h1")).not.toContainText(t.titleLead);
      });

      test("hero: the approved photo loads and nothing overflows", async ({ page }) => {
        const photo = page.getByTestId("case-studies-hero-image");
        await expect(photo).toBeVisible();
        expect(decodeURIComponent((await photo.getAttribute("src")) ?? "")).toContain("case-studies-review.webp");
        await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
        const box = (await photo.boundingBox())!;
        if (width >= 1024) {
          // Tall enough for the whole 16:9 photo.
          expect(box.height).toBeGreaterThanOrEqual((width * 9) / 16 - 1);
        } else {
          // Stacked under the copy, so text never covers the people.
          const copy = (await page.locator("main > section").first().locator("ul").boundingBox())!;
          expect(box.y).toBeGreaterThanOrEqual(copy.y + copy.height);
        }
        expect(await overflow(page)).toBe(0);
      });

      test("chapters follow the CMS menuOrder", async ({ page }) => {
        const exp = expectedCaseStudies(locale);
        await expect(articles(page).locator("h2")).toHaveText(exp.titles);
        // The stub returns its records reversed (menuOrder 3, 2, 1): the page puts menuOrder 1 first.
        await expect(articles(page).nth(0).locator("h2")).toHaveText(
          /^(Stabilising a 200-seat operation|تثبيت تشغيل مركز من ٢٠٠ مقعد)$/,
        );
      });

      test("approach rows: bold label + text replace the plain lines; others keep the CMS text", async ({ page }) => {
        const exp = expectedCaseStudies(locale);
        for (const [i, rows] of exp.approachRows.entries()) {
          if (!rows.length) continue;
          const block = articles(page).nth(i).locator("h3").nth(1).locator("xpath=..");
          await expect(block.locator("p")).toHaveCount(rows.length);
          for (const [j, row] of rows.entries()) {
            const p = block.locator("p").nth(j);
            await expect(p).toContainText(row.text);
            await expect(p.locator("strong")).toHaveCount(row.label ? 1 : 0);
            if (row.label) await expect(p.locator("strong")).toContainText(row.label);
          }
        }
      });

      test("result units render beside the figure only where the CMS has one", async ({ page }) => {
        const exp = expectedCaseStudies(locale);
        for (const [i, units] of exp.resultUnits.entries()) {
          const cards = articles(page).nth(i).locator("ul > li");
          for (const [j, unit] of units.entries()) {
            const spans = cards.nth(j).locator("div > span");
            await expect(spans).toHaveCount(unit ? 2 : 1);
            if (unit) await expect(spans.nth(1)).toHaveText(unit);
          }
        }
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
    const firstFigure = second.locator("ul > li > div > div > span:first-child").first();
    await scrollElementTo(page, firstFigure, 300);
    await expect(firstFigure).toHaveText(exp.resultValues[exp.resultsPerChapter[0]]);
  });
});
