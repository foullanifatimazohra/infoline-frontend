import { test, expect, waitForHydration } from "../support/fixtures";
import { scrollToY, scrollElementTo } from "../support/motion";
import { HOME_SETTINGS_FIXTURE } from "../../support/cms-stub/fixtures.mjs";

/**
 * Home Settings (hero, stats, section headings) with the full CMS fixture,
 * rendered by the real server: English and Arabic, 1440 and 390, both motion
 * preferences. The fixture is test content (the live fields are still empty).
 */
const pick = (locale: "en" | "ar") => {
  const en = HOME_SETTINGS_FIXTURE.en;
  const ar = HOME_SETTINGS_FIXTURE.ar;
  return locale === "en"
    ? { hero: en.hero, stats: en.stats, clients: en.clientsSection, whatWeDo: en.whatWeDoSection, industries: en.industriesSection, partners: en.partnersSection }
    : { hero: ar.heroAr, stats: ar.statsAr, clients: ar.clientsSectionAr, whatWeDo: ar.whatWeDoSectionAr, industries: ar.industriesSectionAr, partners: ar.partnersSectionAr };
};

const hero = (page: import("@playwright/test").Page) => page.locator("main > section").first();
const overflow = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const motion of ["reduce", "no-preference"] as const) {
  test.describe(`Home Settings, motion: ${motion}`, () => {
    test.use({ reducedMotion: motion });

    for (const locale of ["en", "ar"] as const) {
      for (const [width, height] of [
        [1440, 900],
        [390, 844],
      ] as const) {
        test(`${locale} @${width}: hero, stats and section headings come from the CMS`, async ({ page, consoleErrors }) => {
          const data = pick(locale);
          await page.setViewportSize({ width, height });
          await page.goto(`/${locale}`);
          await waitForHydration(page);

          await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
          const section = hero(page);
          await expect(section).toHaveAttribute("data-home-settings", "ok");

          // Headline: lead + accent span (the accent keeps its blue styling).
          const h1 = section.locator("h1");
          await expect(h1).toHaveText(`${data.hero.headlineLead} ${data.hero.headlineAccent}`);
          await expect(h1.locator("span")).toHaveText(data.hero.headlineAccent);
          expect(await h1.locator("span").evaluate((e) => getComputedStyle(e).color)).not.toBe(await h1.evaluate((e) => getComputedStyle(e).color));
          await expect(section.getByText(data.hero.description, { exact: true })).toBeVisible();

          // Photo from the CMS (served through the image optimizer), filling the section.
          const img = section.locator("img").first();
          expect(decodeURIComponent((await img.getAttribute("src")) ?? "")).toContain("home-hero.webp");
          await expect(img).toHaveAttribute("alt", data.hero.imageAlt);
          const box = await section.boundingBox();
          const imgBox = await img.boundingBox();
          expect(Math.round(imgBox!.width)).toBe(Math.round(box!.width));
          expect(Math.round(imgBox!.height)).toBe(Math.round(box!.height));

          // CTAs: internal destination gets the page locale prefix.
          const primary = section.getByRole("link", { name: data.hero.primaryLabel });
          const secondary = section.getByRole("link", { name: data.hero.secondaryLabel });
          await expect(primary).toHaveAttribute("href", `/${locale}${data.hero.primaryUrl}`);
          await expect(secondary).toHaveAttribute("href", `/${locale}${data.hero.secondaryUrl}`);

          // Stats rail: one cell per CMS row, in order, with the figure and the unit.
          const cells = section.locator("ul > li");
          await expect(cells).toHaveCount(data.stats.length);
          for (const [i, s] of data.stats.entries()) {
            await expect(cells.nth(i)).toContainText(s.label);
            if (s.unit) await expect(cells.nth(i)).toContainText(s.unit);
          }

          // Section headings (Clients, What we do, Industries, Partners).
          for (const copy of [data.clients, data.whatWeDo, data.industries, data.partners]) {
            await expect(page.getByRole("heading", { level: 2, name: copy.title, exact: true })).toHaveCount(1);
          }

          expect(await overflow(page)).toBe(0);
          expect(consoleErrors).toEqual([]);
        });
      }

      test(`${locale}: scrolling the whole page keeps the layout inside the viewport`, async ({ page, consoleErrors }) => {
        for (const width of [1440, 390]) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`/${locale}`);
          await waitForHydration(page);
          const total = await page.evaluate(() => document.documentElement.scrollHeight);
          for (let y = 0; y < total; y += 700) {
            await scrollToY(page, y);
            expect(await overflow(page)).toBe(0);
          }
        }
        expect(consoleErrors).toEqual([]);
      });
    }
  });
}

test.describe("Home Settings: entrance and counter interactions are preserved", () => {
  test.use({ reducedMotion: "no-preference" });

  test("stats counters reach the CMS figures after scrolling into view", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en");
    await waitForHydration(page);
    await scrollElementTo(page, hero(page).locator("ul"), 300);
    await page.waitForTimeout(2500);
    const text = await hero(page).locator("ul").innerText();
    for (const s of HOME_SETTINGS_FIXTURE.en.stats) expect(text).toContain(s.value);
  });
});

test.describe("Home Settings: reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("reduced motion: CMS headline and stats settle fully visible and in place; counters show final figures", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en");
    await waitForHydration(page);
    const section = hero(page);
    // Reduced motion: everything settles fully visible and in place (no leftover offset or blur).
    // Entrance travel itself is covered by tests/visual/home-hero.spec.ts.
    await expect.poll(() => section.locator("h1, p, a").evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity).join(","))).toMatch(/^1(,1)*$/);
    const displaced = await section.locator("h1, p, a").evaluateAll((els) =>
      els.flatMap((e) => { const c = getComputedStyle(e); return (c.transform !== "none" && c.transform !== "matrix(1, 0, 0, 1, 0, 0)") || (c.filter !== "none" && c.filter !== "" && c.filter !== "blur(0px)") ? [e.tagName + ":" + c.transform + ":" + c.filter] : []; }),
    );
    expect(displaced).toEqual([]);
    const text = await section.locator("ul").innerText();
    for (const s of HOME_SETTINGS_FIXTURE.en.stats) expect(text).toContain(s.value);
  });
});
