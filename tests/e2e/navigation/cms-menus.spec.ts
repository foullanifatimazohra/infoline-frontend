import type { Page } from "@playwright/test";
import { test, expect, waitForHydration } from "../support/fixtures";
import { footerGroups, headerLabels, legalLabels } from "../support/menus";
import { dirFor, locales } from "../support/messages";

/**
 * Header, Footer and Legal menus served by the CMS stub (scenario `ok`, which
 * mirrors production): hierarchy, order, link targets, locale handling, mobile
 * and keyboard behaviour. Empty and failing menus live in cms-scenarios.spec.ts.
 */

const header = (page: Page) => page.locator("header").first();
const footer = (page: Page) => page.locator("footer");
const HEADER_PATHS = ["/solutions", "/industries", "/case-studies", "/insights", "/about", "/careers"];

for (const locale of locales) {
  test.describe(`${locale} menus`, () => {
    test("header renders the CMS items in order with locale-prefixed routes", async ({ page }) => {
      await page.goto(`/${locale}`);
      await expect(page.locator("html")).toHaveAttribute("dir", dirFor(locale));
      const links = header(page).locator("nav").first().getByRole("link");
      await expect(links).toHaveText(headerLabels(locale));
      await expect(links).toHaveCount(headerLabels(locale).length);
      for (const [i, path] of HEADER_PATHS.entries()) {
        // Locale prefix added exactly once.
        await expect(links.nth(i)).toHaveAttribute("href", `/${locale}${path}`);
      }
      await expect(header(page)).toHaveAttribute("data-nav-status", "ok");
    });

    test("footer renders CMS groups as columns, with their links in order", async ({ page }) => {
      await page.goto(`/${locale}`);
      const groups = footerGroups(locale);
      await expect(footer(page)).toHaveAttribute("data-nav-status", "ok");
      for (const group of groups) {
        const title = footer(page).getByText(group.title, { exact: true });
        await expect(title).toBeAttached();
        const column = title.locator("xpath=..");
        await expect(column.getByRole("link")).toHaveText(group.links);
      }
      // Group titles ("#" parents) are text, never links.
      await expect(footer(page).getByRole("link", { name: groups[0].title, exact: true })).toHaveCount(0);
      for (const href of await footer(page).getByRole("link").evaluateAll((els) =>
        els.map((e) => e.getAttribute("href") ?? ""),
      )) {
        expect(href).not.toMatch(/\/(en|ar)\/(en|ar)(\/|$)/);
        expect(href).not.toMatch(/wp-admin|cms\./);
      }
    });

    test("legal links come from the CMS legal menu", async ({ page }) => {
      await page.goto(`/${locale}`);
      await expect(footer(page)).toHaveAttribute("data-legal-status", "ok");
      const links = footer(page).locator("div.flex.gap-6").getByRole("link");
      await expect(links).toHaveText(legalLabels(locale));
      await expect(links.nth(0)).toHaveAttribute("href", `/${locale}/privacy-policy`);
      await expect(links.nth(1)).toHaveAttribute("href", `/${locale}/terms-and-conditions`);
    });

    test("has no horizontal overflow at 1440px", async ({ page }) => {
      await page.goto(`/${locale}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}

test.describe("keyboard", () => {
  test("header items are reachable with Tab in CMS order", async ({ page }) => {
    await page.goto("/en");
    await waitForHydration(page);
    const nav = header(page).locator("nav").first();
    await page.locator("header a").first().focus(); // logo
    for (const label of headerLabels("en")) {
      await page.keyboard.press("Tab");
      await expect(nav.getByRole("link", { name: label, exact: true })).toBeFocused();
    }
  });
});

test.describe("language switching", () => {
  test("switching to Arabic shows the Arabic menus and back restores English", async ({ page }) => {
    await page.goto("/en/about");
    await waitForHydration(page);
    await page.locator("header").getByRole("button", { name: "العربية" }).first().click();
    await expect(page).toHaveURL(/\/ar\/about$/);
    await expect(header(page).locator("nav").first().getByRole("link")).toHaveText(headerLabels("ar"));
    await expect(header(page).locator('nav [aria-current="page"]')).toHaveText("من نحن");
    await expect(footer(page).getByText(footerGroups("ar")[0].title, { exact: true })).toBeAttached();
    // No English CMS record leaks into the Arabic menus.
    await expect(header(page).locator("nav").first()).not.toContainText("About");
    await expect(footer(page)).not.toContainText("Privacy policy");

    await page.locator("header").getByRole("button", { name: "English" }).first().click();
    await expect(page).toHaveURL(/\/en\/about$/);
    await expect(header(page).locator("nav").first().getByRole("link")).toHaveText(headerLabels("en"));
  });
});

test.describe("mobile (390px)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const locale of locales) {
    test(`${locale}: drawer lists the CMS items, navigates, and nothing overflows`, async ({ page }) => {
      await page.goto(`/${locale}`);
      await waitForHydration(page);
      await expect(header(page).locator("nav").first()).toBeHidden(); // desktop nav hidden
      const toggle = header(page).locator("button[aria-expanded]");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      const drawer = page.locator("nav[id]").filter({ has: page.getByRole("list") });
      for (const label of headerLabels(locale)) {
        await expect(drawer.getByRole("link", { name: label, exact: true })).toBeVisible();
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);

      await drawer.getByRole("link", { name: headerLabels(locale)[0], exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/solutions$`));
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
    });

    test(`${locale}: footer fits the viewport`, async ({ page }) => {
      await page.goto(`/${locale}`);
      await footer(page).scrollIntoViewIfNeeded();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      ).toBeLessThanOrEqual(0);
    });
  }
});
