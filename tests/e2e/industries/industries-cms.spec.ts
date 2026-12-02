import type { Page } from "@playwright/test";
import { test, expect, waitForHydration } from "../support/fixtures";
import { dirFor, locales, messages } from "../support/messages";
import { expectedIndustries } from "../support/industries";
import { scrollElementTo } from "../support/motion";

/**
 * Industries are CMS content (shared stub: six synthetic sectors per language
 * plus the Industries hub). The page must show exactly what the CMS says, in
 * CMS order, with nothing from the retired static copy, and keep the approved
 * layout at desktop and mobile.
 */

const cards = (page: Page) => page.locator("article[id^='sec-']");
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const locale of locales) {
  for (const width of [1440, 390]) {
    test.describe(`${locale} @${width}`, () => {
      test.beforeEach(async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}/industries`);
        await waitForHydration(page);
        await expect(page.locator("html")).toHaveAttribute("dir", dirFor(locale));
      });

      test("one card per CMS record, in CMS order, numbered, with CMS content", async ({ page }) => {
        const exp = expectedIndustries(locale);
        await expect(cards(page)).toHaveCount(exp.titles.length);
        for (const [i, title] of exp.titles.entries()) {
          const card = cards(page).nth(i);
          await expect(card).toHaveAttribute("id", `sec-${exp.slugs[i]}`);
          await expect(card.locator("h3")).toHaveText(title);
          await expect(card).toContainText(String(i + 1).padStart(2, "0"));
          await expect(card).toContainText(exp.summaries[i]);
          await expect(card).toContainText(messages[locale].IndustriesPage.sectors.summaryLabel);
          for (const tag of exp.tags[i]) await expect(card).toContainText(tag);
          await expect(card.getByRole("link", { name: exp.ctaLabels[i] })).toHaveCount(1);
        }
      });

      test("hero: hub intro and an index linking every card", async ({ page }) => {
        const exp = expectedIndustries(locale);
        const hero = page.locator("main > section").first();
        await expect(hero.getByText(exp.intro, { exact: true })).toBeVisible();
        const links = hero.locator("ul a");
        await expect(links).toHaveCount(exp.titles.length);
        for (const [i, title] of exp.titles.entries()) {
          await expect(links.nth(i)).toContainText(title);
          await expect(links.nth(i)).toHaveAttribute("href", new RegExp(`#sec-${exp.slugs[i]}$`));
        }
        await expect(page.locator("main h1")).toContainText(exp.headingLead);
        await expect(page.locator("main h1")).toContainText(exp.headingAccent);
      });

      test("card headline is the CMS industryHeadline, between the title and the summary", async ({ page }) => {
        const exp = expectedIndustries(locale);
        for (const [i, headline] of exp.headlines.entries()) {
          const card = cards(page).nth(i);
          await expect(card.getByText(headline, { exact: true })).toBeVisible();
          const order = await card.evaluate(
            (el, h) => {
              const text = el.textContent ?? "";
              return [text.indexOf(el.querySelector("h3")!.textContent ?? ""), text.indexOf(h)];
            },
            headline,
          );
          expect(order[1]).toBeGreaterThan(order[0]);
        }
      });

      test("'How does CX differ' and the FAQ are the CMS blocks", async ({ page }) => {
        const exp = expectedIndustries(locale);
        const differ = page.locator("main section", { has: page.locator("h2", { hasText: exp.differ.heading }) }).first();
        await expect(differ.getByText(exp.differ.description, { exact: true })).toBeVisible();
        // Items are mapped but hidden until the Designer approves a list slot.
        for (const item of exp.differ.items) {
          await expect(differ.getByText(item.title, { exact: true })).toHaveCount(0);
          await expect(differ.getByText(item.description, { exact: true })).toHaveCount(0);
        }
        await expect(page.locator("main h2", { hasText: exp.faq.heading })).toBeVisible();
        for (const item of exp.faq.items) await expect(page.getByRole("button", { name: item.question })).toBeVisible();
        const text = (await page.locator("main").innerText()).replace(/\s+/g, " ");
        expect(text).not.toContain("Does the operating model change by sector");
      });

      test("sectors title is the hub heading; closing band is the hub CTA", async ({ page }) => {
        const exp = expectedIndustries(locale);
        await expect(page.locator("main h2", { hasText: exp.heading }).first()).toBeVisible();
        const band = page.locator("main section", { has: page.locator("h3", { hasText: exp.ctaHeading }) }).last();
        await expect(band).toContainText(exp.ctaDescription);
        await expect(band.getByRole("link", { name: exp.ctaLabel })).toHaveAttribute("href", /\/contact$/);
      });

      test("no static sector copy is left on the page", async ({ page }) => {
        const retired = messages[locale].IndustriesPage.sectors.items;
        const text = (await page.locator("main").innerText()).replace(/\s+/g, " ");
        for (const s of retired) {
          expect(text).not.toContain(s.headline);
          expect(text).not.toContain(s.summary.slice(0, 40));
        }
        expect(text).not.toMatch(/\[[^\]]*\]|undefined|\bnull\b/);
      });

      test("card photos load from CMS media; layout never overflows", async ({ page }) => {
        const first = cards(page).first();
        await scrollElementTo(page, first, 120);
        const img = first.locator("img").first();
        expect(await img.getAttribute("src")).toMatch(/\/_next\/image|\/stub-media\//);
        // decode(), not naturalWidth: with the `sizes` srcset the browser reports a density-corrected
        // naturalWidth, which rounds to 0 for the stub's 1x1 fixture photo.
        await expect
          .poll(() => img.evaluate((i: HTMLImageElement) => i.complete && !!i.currentSrc && i.decode().then(() => true, () => false)))
          .toBe(true);
        await expect(img).toHaveAttribute("alt", /\S/);
        expect(await overflow(page)).toBe(0);
      });

      test("clients ticker (reduced motion) keeps its logos reachable", async ({ page }) => {
        const wrapped = page.locator("[data-logo-marquee=wrapped]");
        await expect(wrapped).toHaveCount(1);
        await expect(wrapped.locator("img[aria-hidden=true]")).toHaveCount(0);
        expect(await overflow(page)).toBe(0);
      });
    });
  }
}

test.describe("deep links", () => {
  test("a hero index link lands on its card", async ({ page }) => {
    const exp = expectedIndustries("en");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`/en/industries#sec-${exp.slugs[3]}`);
    await waitForHydration(page);
    await expect
      .poll(async () => Math.round(await cards(page).nth(3).evaluate((el) => el.getBoundingClientRect().top)), { timeout: 5000 })
      .toBeLessThanOrEqual(110);
  });
});
