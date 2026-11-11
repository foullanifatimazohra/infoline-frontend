import { test, expect, waitForHydration } from "../support/fixtures";
import { messages } from "../support/messages";

/**
 * Vacancies come from the CMS (the shared stub serves one role per language),
 * never from the static locale copy.
 */
test.use({ reducedMotion: "reduce" });

const cms = { en: "Quality Analyst", ar: "محلل جودة" } as const;

for (const locale of ["en", "ar"] as const) {
  for (const [w, h] of [
    [1440, 1080],
    [390, 844],
  ] as const) {
    test(`${locale} @${w}: renders the CMS vacancy, not the static roles`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`/${locale}/careers`);
      await waitForHydration(page);

      const rows = page.locator("#vacancies ul > li");
      await expect(rows).toHaveCount(1);
      await expect(rows.first()).toContainText(cms[locale]);

      const staticRoles = messages[locale].CareersPage.vacancies.roles as { title: string }[];
      for (const role of staticRoles) await expect(page.locator("#vacancies")).not.toContainText(role.title);

      await expect(page.locator("#vacancies")).not.toContainText(/undefined|null/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
  }
}
