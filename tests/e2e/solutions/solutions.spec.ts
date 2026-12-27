import { test, expect, waitForHydration } from "../support/fixtures";
import { dirFor, locales, messages } from "../support/messages";
import { expectedSolutions } from "../support/solutions";

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
];
const DETAIL = "/solutions/managed-branch-retail";

for (const locale of locales) {
  const s = messages[locale].SolutionsPage;
  const exp = expectedSolutions(locale);

  test.describe(`solutions (${locale})`, () => {
    test("hero headline and buttons, partner CTA copy and ninth-service entries come from the CMS", async ({ page }) => {
      await page.goto(`/${locale}/solutions`);
      await waitForHydration(page);
      await expect(page.locator("html")).toHaveAttribute("dir", dirFor(locale));

      const hero = page.locator("main section").first();
      await expect(page.locator("main h1")).toContainText(exp.hero.titleLead);
      await expect(page.locator("main h1")).toContainText(exp.hero.titleAccent);
      await expect(hero.getByText(exp.hero.description, { exact: true })).toBeVisible();
      await expect(hero.getByRole("link", { name: exp.hero.primaryLabel })).toHaveAttribute(
        "href",
        `/${locale}${exp.hero.primaryUrl}`,
      );
      await expect(hero.getByRole("link", { name: exp.hero.secondaryLabel })).toHaveAttribute("href", exp.hero.secondaryUrl);

      const partner = page.getByRole("heading", { name: exp.partner.heading }).locator("xpath=ancestor::section[1]");
      await expect(partner.getByText(exp.partner.description, { exact: true })).toBeVisible();
      await expect(partner.getByRole("link", { name: exp.partner.primaryLabel })).toBeVisible();

      const m = s.managedBranch;
      await expect(page.locator(`main a[href="/${locale}${DETAIL}"]:visible`)).toHaveCount(2); // hero index + the visible catalogue layout (rail or mobile row)
      await page.locator(`#catalogue a[href="/${locale}${DETAIL}"]:visible`).click();
      await expect(page).toHaveURL(new RegExp(`${DETAIL}$`));
      await expect(page.getByRole("heading", { level: 1, name: m.title })).toBeVisible();
    });

    test("managed-branch page: overview, nine areas and the seven-stage model, in the approved order", async ({ page }) => {
      const m = s.managedBranch;
      expect(m.areas).toHaveLength(9);
      expect(m.tags).toHaveLength(7);
      await page.goto(`/${locale}${DETAIL}`);
      await waitForHydration(page);
      const main = page.locator("main");
      await expect(main.getByRole("heading", { level: 1 })).toHaveText(m.title);
      await expect(main.getByText(m.overview, { exact: true })).toBeVisible();
      await expect(main.getByRole("heading", { level: 2 })).toHaveText([m.overviewLabel, m.provideHeading, m.operateHeading]);
      await expect(main.getByRole("heading", { level: 3 })).toHaveText(m.areas.map((a) => a.title));
      await expect(main.locator("h3 + p")).toHaveText(m.areas.map((a) => a.description));
      await expect(main.locator("ol > li")).toHaveText(m.tags);
      await expect(main.getByText(m.operateNote, { exact: true })).toBeVisible();
    });

    test("partner CTA secondary button is a real link from the CMS; there is no disabled placeholder", async ({ page }) => {
      await page.goto(`/${locale}/solutions`);
      await waitForHydration(page);
      const cta = page.getByRole("heading", { name: exp.partner.heading }).locator("xpath=ancestor::section[1]");
      await expect(cta.getByRole("link", { name: exp.partner.secondaryLabel })).toHaveAttribute("href", `/${locale}${exp.partner.secondaryUrl}`);
      await expect(cta.getByRole("link")).toHaveCount(2);
      await expect(cta.getByRole("button")).toHaveCount(0);
    });

    test("FAQ is the CMS FAQ: heading, questions, first answer open, no static questions", async ({ page }) => {
      await page.goto(`/${locale}/solutions`);
      await waitForHydration(page);
      await expect(page.locator("main h2", { hasText: exp.faq.heading })).toBeVisible();
      const questions = page.locator("main button[aria-expanded]").filter({ hasText: exp.faq.items[0].question });
      await expect(questions).toHaveCount(1);
      for (const item of exp.faq.items) await expect(page.getByRole("button", { name: item.question })).toBeVisible();
      await expect(page.getByText(exp.faq.items[0].answer, { exact: true })).toBeVisible();
      const text = (await page.locator("main").innerText()).replace(/\s+/g, " ");
      expect(text).not.toContain("Can data stay inside Oman");
    });

    test("services 01-08 still switch the catalogue", async ({ page }) => {
      await page.goto(`/${locale}/solutions`);
      await waitForHydration(page);
      for (const title of exp.titles) {
        await page.locator("#catalogue button:visible", { hasText: title }).first().click();
        await expect(page.locator("#catalogue h2", { hasText: title }).last()).toBeVisible();
      }
    });

    for (const vp of VIEWPORTS) {
      test(`${vp.name}: no horizontal overflow`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        for (const path of ["/solutions", DETAIL]) {
          await page.goto(`/${locale}${path}`);
          await waitForHydration(page);
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(overflow, path).toBeLessThanOrEqual(0);
        }
      });
    }

    test("partner CTA keeps the static fallback and mounts no video under reduced motion", async ({ page }) => {
      await page.goto(`/${locale}/solutions`);
      await waitForHydration(page);
      const cta = page.getByRole("heading", { name: exp.partner.heading }).locator("xpath=ancestor::section[1]");
      await expect(cta.locator("img")).toHaveCount(1);
      await expect(cta.locator("video")).toHaveCount(0);
    });

    test.describe("with motion allowed", () => {
      test.use({ reducedMotion: "no-preference" });

      test("partner CTA video loads lazily, plays in view and pauses out of view", async ({ page }) => {
        await page.goto(`/${locale}/solutions`);
        await waitForHydration(page);
        const video = page.locator("video:has(source[src$='Solutions-partnership-CTA.mp4'])");
        await expect(video).toHaveCount(1);
        await expect(video).toHaveJSProperty("preload", "none");
        await expect(video).toHaveJSProperty("muted", true);
        await expect(video).toHaveJSProperty("loop", true);
        await video.scrollIntoViewIfNeeded();
        // Bundled Chromium has no H.264: assert playback only where it can decode.
        const canPlay = await video.evaluate((v: HTMLVideoElement) => v.canPlayType('video/mp4; codecs="avc1.42E01E"') !== "");
        if (canPlay) {
          await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused)).toBe(true);
          await page.locator("footer").scrollIntoViewIfNeeded();
          await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
        }
      });
    });
  });
}

test("sitemap lists the managed-branch route for every locale", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const locale of locales) expect(xml).toContain(`/${locale}${DETAIL}`);
});
