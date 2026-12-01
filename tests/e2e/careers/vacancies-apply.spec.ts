import { test, expect, waitForHydration } from "../support/fixtures";

/**
 * Designer closure report (7 Nov 2026): the Apply label must stay on one line in every row.
 * PM feedback (Dec 2026): Apply opens the CMS `portalUrl` (external recruitment portal).
 * Navigation is intercepted and the portal is never contacted; no form exists on the row.
 */
test.use({ reducedMotion: "reduce" });

for (const locale of ["en", "ar"] as const) {
  for (const [w, h] of [[1440, 1080], [390, 844]] as const) {
    test(`${locale} @${w}: Apply is a single-line external link to the CMS portal, no overflow`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(`/${locale}/careers`);
      await waitForHydration(page);
      const links = page.locator("main ul li a[target='_blank']");
      expect(await links.count()).toBeGreaterThan(0);
      for (const a of await links.all()) {
        await a.scrollIntoViewIfNeeded();
        const lh = await a.evaluate((e) => parseFloat(getComputedStyle(e).lineHeight));
        expect((await a.boundingBox())!.height).toBeLessThanOrEqual(lh + 1);
        await expect(a).toHaveAttribute("href", /^https?:\/\//);
        await expect(a).toHaveAttribute("rel", "noopener noreferrer");
      }
      await expect(page.locator("main form")).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
  }
}

test("en: Apply click and keyboard activation open the CMS portal URL in a new tab (intercepted)", async ({ page, context }) => {
  await page.goto("/en/careers");
  await waitForHydration(page);
  const link = page.locator("main ul li a[target='_blank']").first();
  const href = (await link.getAttribute("href"))!;
  await context.route(href, (route) => route.fulfill({ status: 200, body: "intercepted" }));
  const [popup] = await Promise.all([context.waitForEvent("page"), link.click()]);
  expect(popup.url()).toBe(href);
  await popup.close();
  await link.focus();
  const [popup2] = await Promise.all([context.waitForEvent("page"), page.keyboard.press("Enter")]);
  expect(popup2.url()).toBe(href);
  await popup2.close();
});
