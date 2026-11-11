import type { Page } from "@playwright/test";
import { test, expect, waitForHydration } from "../support/fixtures";
import { dirFor, locales, messages } from "../support/messages";

/**
 * About › Company documents are CMS content (`aboutSettings.companyProfile`,
 * served here by the shared synthetic stub: heading/intro, an English and an
 * Arabic PDF with labels and sizes). The section must show the CMS values, link
 * the real files, keep the approved layout and never overflow.
 */

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// Stub fixture (tests/support/cms-stub/fixtures.mjs › companyProfile).
const STUB = {
  en: { heading: "Company profile", intro: "Download our profile." },
  ar: { heading: "ملف الشركة (تجريبي)", intro: "حمّل ملفنا التعريفي (نص تجريبي)." },
  rows: [
    { label: { en: "English", ar: "English" }, file: "profile-en.pdf", meta: "PDF · 1.0 MB" },
    { label: { en: "العربية", ar: "العربية" }, file: "profile-ar.pdf", meta: "PDF · 2.0 MB" },
  ],
};

for (const locale of locales) {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ] as const) {
    test.describe(`${locale} @${width}`, () => {
      test.use({ reducedMotion: "reduce" });

      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.goto(`/${locale}/about`);
        await waitForHydration(page);
        await expect(page.locator("html")).toHaveAttribute("dir", dirFor(locale));
      });

      test("heading, intro, labels, sizes and file links come from the CMS", async ({ page }) => {
        const section = page.locator("main section").filter({ hasText: STUB[locale].heading });
        await expect(section.locator("h2")).toHaveText(STUB[locale].heading);
        await expect(section.getByText(STUB[locale].intro, { exact: true })).toBeVisible();

        const links = section.locator("a[download]");
        await expect(links).toHaveCount(2);
        for (const [i, row] of STUB.rows.entries()) {
          const link = links.nth(i);
          await expect(link).toHaveAttribute("href", new RegExp(`/${row.file}$`));
          await expect(link).toContainText(row.label[locale]);
          await expect(link).toContainText(row.meta);
          await expect(link).toContainText(messages[locale].AboutPage.documents.items[i].cta);
        }
        // Real files: no disabled placeholder buttons left in the section.
        await expect(section.locator("button[disabled]")).toHaveCount(0);
      });

      test("no horizontal overflow", async ({ page }) => {
        await page.locator("main section").filter({ hasText: STUB[locale].heading }).scrollIntoViewIfNeeded();
        expect(await overflow(page)).toBe(0);
      });
    });
  }
}
