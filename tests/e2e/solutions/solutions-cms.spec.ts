import type { Page } from "@playwright/test";
import { test, expect, waitForHydration } from "../support/fixtures";
import { dirFor, locales, messages } from "../support/messages";
import { expectedSolutions } from "../support/solutions";

/**
 * Solutions are CMS content (shared stub: eight synthetic services per language
 * plus the Solutions hub). The page must show exactly what the CMS says, in CMS
 * order, with nothing from the retired static catalogue, and keep the approved
 * layout at desktop and mobile.
 */

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const locale of locales) {
  const exp = expectedSolutions(locale);
  const s = messages[locale].SolutionsPage;

  for (const width of [1440, 390]) {
    test.describe(`${locale} @${width}`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}/solutions`);
        await waitForHydration(page);
        await expect(page.locator("html")).toHaveAttribute("dir", dirFor(locale));
      });

      test("hero index: one numbered entry per CMS record, then the managed-branch entry", async ({ page }) => {
        const items = page.locator("main > section").first().locator("ul li");
        await expect(items).toHaveCount(exp.titles.length + 1);
        for (const [i, title] of exp.titles.entries()) {
          await expect(items.nth(i)).toContainText(String(i + 1).padStart(2, "0"));
          await expect(items.nth(i)).toContainText(title);
        }
        await expect(items.last()).toContainText(String(exp.titles.length + 1).padStart(2, "0"));
      });

      test("catalogue heading and intro come from the Solutions hub", async ({ page }) => {
        const catalogue = page.locator("#catalogue");
        await expect(catalogue.locator("h2").first()).toHaveText(exp.heading);
        await expect(catalogue.getByText(exp.intro, { exact: true })).toBeVisible();
      });

      test("first service shows CMS summary, paragraphs, tags and its valid CTA", async ({ page }) => {
        const detail =
          width >= 1024
            ? page.locator("#catalogue h2").last().locator("xpath=..")
            : page.locator("#catalogue [id^='cat-panel-m-']").first();
        await expect(detail).toContainText(exp.titles[0]);
        await expect(detail).toContainText(exp.summaries[0]);
        // Figma 636:21781: "What this covers" and its paragraphs are removed from the panel.
        await expect(detail).not.toContainText(s.catalogue.coversLabel);
        for (const tag of exp.tags[0]) await expect(detail).toContainText(tag);
        await expect(detail.getByRole("link", { name: exp.ctaLabels[0] })).toHaveAttribute("href", /\/contact$/);
      });

      test("a CTA aimed at a non-public host renders no button", async ({ page }) => {
        // Stub service #3 (index 2) carries an unusable destination.
        await page.goto(`/${locale}/solutions#cat-${encodeURIComponent(exp.slugs[2])}`);
        await waitForHydration(page);
        const detail =
          width >= 1024
            ? page.locator("#catalogue h2").last().locator("xpath=..")
            : page.locator("#catalogue [id^='cat-panel-m-']").first();
        await expect(detail).toContainText(exp.titles[2]);
        await expect(detail.getByRole("link")).toHaveCount(0);
      });

      test("no horizontal overflow and no retired static catalogue copy", async ({ page }) => {
        expect(await overflow(page)).toBe(0);
        const text = (await page.locator("main").innerText()).replace(/\s+/g, " ");
        expect(text).not.toContain("You own the customer");
        expect(text).not.toContain("Standard service level 80/20");
        expect(text).not.toMatch(/\[[^\]]*\]|undefined|\bnull\b/);
      });
    });
  }

  test(`${locale}: managed-branch rail lists the CMS services and links to their anchors`, async ({ page }) => {
    await page.goto(`/${locale}/solutions/managed-branch-retail`);
    await waitForHydration(page);
    const rail = page.locator("nav a[href*='/solutions#cat-']");
    await expect(rail).toHaveCount(exp.titles.length);
    for (const [i, title] of exp.titles.entries()) await expect(rail.nth(i)).toContainText(title);
    await expect(page.locator("main [aria-current='page']")).toContainText(String(exp.titles.length + 1).padStart(2, "0"));
  });
}

test("hero index deep-link switches the catalogue to that CMS service", async ({ page }) => {
  const exp = expectedSolutions("en");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/solutions");
  await waitForHydration(page);
  await page.locator("main > section").first().getByRole("button", { name: new RegExp(exp.titles[3]) }).click();
  await expect(page.locator("#catalogue h2", { hasText: exp.titles[3] }).last()).toBeVisible();
});

for (const locale of locales) {
  test(`/${locale}/solutions: a menu link to a service switches the open one on the same page`, async ({ page }) => {
    const exp = expectedSolutions(locale);
    await page.goto(`/${locale}/solutions`);
    await waitForHydration(page);
    for (const slug of [exp.slugs[2], exp.slugs[1]]) {
      // What a menu <Link> does on click (the stub menus have no service anchor).
      await page.evaluate((href) => {
        const { router } = (window as unknown as { next: { router: { push(h: string): void } } }).next;
        const a = Object.assign(document.createElement("a"), { href });
        a.addEventListener("click", (e) => {
          e.preventDefault();
          router.push(href);
        });
        document.body.append(a);
        a.click();
        a.remove();
      }, `/${locale}/solutions#cat-${encodeURIComponent(slug)}`);
      await expect(page.locator(`[id="cat-btn-${slug}"]`)).toHaveAttribute("aria-pressed", "true");
      await expect.poll(() => decodeURIComponent(new URL(page.url()).hash)).toBe(`#cat-${slug}`);
    }
  });
}
