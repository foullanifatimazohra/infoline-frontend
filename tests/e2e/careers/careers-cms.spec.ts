import type { Page } from "@playwright/test";
import { test, expect, waitForHydration } from "../support/fixtures";
import { careersFixture } from "../support/careers";
import { dirFor, locales, messages } from "../support/messages";
import { scrollToY } from "../support/motion";

/**
 * Careers page editorial content (hero, capability, why join, traits, closing CTA)
 * comes from `careersSettings` (EN `careersPage` / AR `careersPageAr`), served here
 * by the shared synthetic stub. The fixture is TEST content: the live CMS fields
 * are still empty. Every section must show the CMS values for its language, keep
 * the approved layout, load its media and never overflow, with motion allowed and
 * reduced. The vacancies table (its own query) stays CMS-driven and its Apply
 * controls stay disabled.
 */

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const sectionWith = (page: Page, level: 1 | 2 | 3, name: string) =>
  page.locator("main > section", { has: page.getByRole("heading", { level, name, exact: true }) });

const vacancy = { en: "Quality Analyst", ar: "محلل جودة" } as const;

for (const motion of ["reduce", "no-preference"] as const) {
  test.describe(`Careers CMS content, motion: ${motion}`, () => {
    test.use({ reducedMotion: motion });

    for (const locale of locales) {
      for (const [width, height] of [
        [1440, 900],
        [390, 844],
      ] as const) {
        test(`${locale} @${width}: all five groups show the CMS content`, async ({ page, consoleErrors }) => {
          const cms = careersFixture(locale);
          const label = messages[locale].CareersPage;
          await page.setViewportSize({ width, height });
          await page.goto(`/${locale}/careers`);
          await waitForHydration(page);
          await expect(page.locator("html")).toHaveAttribute("dir", dirFor(locale));
          await expect(page.locator("main")).toHaveAttribute("data-careers-page", "ok");

          // Hero: eyebrow, title, description, CMS photo, fixed "view roles" button.
          const hero = page.locator("main > section").first();
          await expect(hero.getByRole("heading", { level: 1, name: cms.hero.title, exact: true })).toBeVisible();
          await expect(hero.getByText(cms.hero.eyebrow, { exact: true })).toBeVisible();
          await expect(hero.getByText(cms.hero.description, { exact: true })).toBeVisible();
          expect(decodeURIComponent((await hero.getByTestId("careers-hero-image").getAttribute("src")) ?? "")).toContain("careers-hero.jpg");
          await expect(hero.getByRole("link", { name: label.hero.cta.label })).toHaveAttribute("href", /#vacancies$/);

          // Capability: heading, intro, figure over caption (title = figure).
          const cap = sectionWith(page, 2, cms.capability.heading);
          await cap.scrollIntoViewIfNeeded();
          await expect(cap.getByText(label.capability.eyebrow, { exact: true })).toBeVisible();
          await expect(cap.getByText(cms.capability.intro, { exact: true })).toBeVisible();
          await expect(cap.locator("ul > li p")).toHaveText(cms.capability.items.map((i) => i.description));
          await expect(cap.locator("ul > li")).toHaveCount(cms.capability.items.length);

          // Why join: heading, intro, one card per benefit with its CMS icon; descriptions are not drawn.
          const why = sectionWith(page, 2, cms.whyJoin.heading);
          await why.scrollIntoViewIfNeeded();
          await expect(why.getByText(label.learn.eyebrow, { exact: true })).toBeVisible();
          await expect(why.getByText(cms.whyJoin.intro, { exact: true })).toBeVisible();
          const cards = why.locator("ul > li").filter({ has: page.locator("p") });
          await expect(cards.locator("p")).toHaveText(cms.whyJoin.benefits.map((b) => b.benefitTitle));
          await expect(cards.locator('span[role="img"][style*="mask-image"]')).toHaveCount(cms.whyJoin.benefits.length);
          await expect(why.getByText("Test description")).toHaveCount(0);
          // The fixed glass CTA keeps its disabled talent-network control.
          await expect(why.getByRole("button", { name: label.learn.cta.secondary.label })).toBeDisabled();

          // Traits: heading and one pill per title.
          const traits = sectionWith(page, 2, cms.traits.heading);
          await traits.scrollIntoViewIfNeeded();
          await expect(traits.getByText(label.traits.eyebrow, { exact: true })).toBeVisible();
          await expect(traits.locator("ul > li h3")).toHaveText(cms.traits.items.map((i) => i.title));

          // Vacancies keep their own CMS source; Apply stays disabled; no application form.
          const rows = page.locator("#vacancies ul > li");
          await rows.first().scrollIntoViewIfNeeded();
          await expect(rows).toHaveCount(1);
          await expect(rows.first()).toContainText(vacancy[locale]);
          for (const b of await page.locator("#vacancies button").all()) await expect(b).toBeDisabled();
          await expect(page.locator("main form, #apply")).toHaveCount(0);

          // Closing CTA: copy and both buttons, localised internal route and a same-page anchor.
          const band = sectionWith(page, 3, cms.closingCta.heading);
          await band.scrollIntoViewIfNeeded();
          await expect(band.getByText(cms.closingCta.description, { exact: true })).toBeVisible();
          await expect(band.getByRole("link", { name: cms.closingCta.primaryLabel })).toHaveAttribute("href", `/${locale}${cms.closingCta.primaryUrl}`);
          await expect(band.getByRole("link", { name: cms.closingCta.secondaryLabel })).toHaveAttribute("href", cms.closingCta.secondaryUrl);

          expect(await overflow(page)).toBe(0);
          expect(consoleErrors).toEqual([]); // includes hydration errors
        });
      }
    }
  });
}

test.describe("Careers media", () => {
  test("the hero photo and every card icon load and nothing is broken", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/careers");
    await waitForHydration(page);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 700) await scrollToY(page, y);
    await scrollToY(page, 0);
    const broken = await page.evaluate(async () => {
      const imgs = [...document.querySelectorAll<HTMLImageElement>("main img")];
      await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));
      return imgs.filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src);
    });
    expect(broken).toEqual([]);

    // The card icons are CSS masks on the next/image optimizer URL (same-origin), not the raw CMS URL.
    const masks = await page.locator('main span[role="img"][style*="mask-image"]').evaluateAll((els) =>
      els.map((el) => (el as HTMLElement).style.maskImage || (el as HTMLElement).style.webkitMaskImage),
    );
    expect(masks).toHaveLength(4);
    for (const m of masks) expect(m).toContain("/_next/image");
  });
});
