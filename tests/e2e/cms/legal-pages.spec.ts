import { test, expect } from "../support/fixtures";
import { dirFor, locales } from "../support/messages";

/**
 * CMS legal pages against the shared stub (scenario `ok`, so safe in parallel).
 * Stub copy is defined in tests/support/cms-stub/fixtures.mjs (LegalPageByUri).
 * The missing-Arabic-translation outcome needs another scenario and lives in
 * cms-scenarios.spec.ts.
 */

const PAGES = {
  "privacy-policy": { en: "Privacy Policy", ar: "سياسة الخصوصية", body: { en: "Stub English privacy body.", ar: "نص تجريبي عربي لسياسة الخصوصية." } },
  "terms-and-conditions": { en: "Terms & Conditions", ar: "الشروط والأحكام", body: { en: "Stub English terms body.", ar: "نص تجريبي عربي للشروط والأحكام." } },
} as const;

const LEGAL_LABELS = {
  en: ["Privacy policy", "Terms & Conditions"],
  ar: ["سياسة الخصوصية", "الشروط والأحكام"],
} as const;

for (const locale of locales) {
  for (const [slug, copy] of Object.entries(PAGES)) {
    test(`/${locale}/${slug} renders the CMS page`, async ({ page }) => {
      const response = await page.goto(`/${locale}/${slug}`);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("html")).toHaveAttribute("dir", dirFor(locale));
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveText(copy[locale]);
      const body = page.locator("[data-cms-body]");
      await expect(body).toContainText(copy.body[locale]);
      // Arabic never shows the English page's copy.
      if (locale === "ar") await expect(body).not.toContainText(copy.body.en);
    });
  }

  test(`/${locale} footer links open both legal pages`, async ({ page }) => {
    await page.goto(`/${locale}`);
    const footer = page.locator("footer");
    for (const [i, slug] of (["privacy-policy", "terms-and-conditions"] as const).entries()) {
      await page.goto(`/${locale}`);
      // Labels come from the CMS legal menu (stub fixtures mirror production).
      const label = LEGAL_LABELS[locale][i];
      await footer.getByRole("link", { name: label, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/${slug}$`));
      await expect(page.locator("h1")).toHaveText(PAGES[slug][locale]);
    }
  });
}
