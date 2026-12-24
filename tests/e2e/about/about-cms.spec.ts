import type { Page } from "@playwright/test";
import { test, expect, waitForHydration } from "../support/fixtures";
import { aboutFixture } from "../support/about";
import { dirFor, locales, messages } from "../support/messages";
import { scrollToY } from "../support/motion";

/**
 * About page content (hero, who we are, accountability, scale, credentials,
 * vision, capability, leadership, closing CTA) comes from `aboutSettings`
 * (EN `aboutPage` / AR `aboutPageAr`), served here by the shared synthetic stub.
 * The fixture is TEST content: the live CMS fields are still empty. Every section
 * must show the CMS values for its language, keep the approved layout, load its
 * media and never overflow, with motion allowed and reduced.
 */

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** A Leadership photo in the transparent cut-out rendering. */
const CUTOUT = 'span[class*="rounded-b-"] > img';

const sectionWith = (page: Page, level: 1 | 2 | 3, name: string) =>
  page.locator("main > section", { has: page.getByRole("heading", { level, name, exact: true }) });

for (const motion of ["reduce", "no-preference"] as const) {
  test.describe(`About CMS content, motion: ${motion}`, () => {
    test.use({ reducedMotion: motion });

    for (const locale of locales) {
      for (const [width, height] of [
        [1440, 900],
        [390, 844],
      ] as const) {
        test(`${locale} @${width}: all nine sections show the CMS content`, async ({ page, consoleErrors }) => {
          const cms = aboutFixture(locale);
          const label = messages[locale].AboutPage;
          await page.setViewportSize({ width, height });
          await page.goto(`/${locale}/about`);
          await waitForHydration(page);
          await expect(page.locator("html")).toHaveAttribute("dir", dirFor(locale));
          await expect(page.locator("main")).toHaveAttribute("data-about-page", "ok");

          // Hero: eyebrow, title, description, poster and the CMS video.
          const hero = page.locator("main > section").first();
          await expect(hero.getByRole("heading", { level: 1, name: cms.hero.title!, exact: true })).toBeVisible();
          await expect(hero.getByText(cms.hero.eyebrow!, { exact: true })).toBeVisible();
          await expect(hero.getByText(cms.hero.description!, { exact: true })).toBeVisible();
          const video = hero.getByTestId("about-hero-video");
          await expect(video.locator("source")).toHaveAttribute("src", /about-hero\.webm$/);
          await expect(video.locator("source")).toHaveAttribute("type", "video/webm");
          expect(decodeURIComponent((await hero.getByTestId("about-hero-poster").getAttribute("src")) ?? "")).toContain("about-hero-poster.jpg");
          for (const id of ["about-hero-glow", "about-hero-skyline", "about-hero-overlay"]) {
            await expect(hero.getByTestId(id)).toBeAttached();
          }

          // Who we are: heading, every paragraph, the photo across three windows (CMS image).
          const who = sectionWith(page, 2, cms.whoWeAre.heading!);
          await who.scrollIntoViewIfNeeded();
          await expect(who.getByText(label.whoWeAre.eyebrow, { exact: true })).toBeVisible();
          for (const p of cms.whoWeAre.body!.split(/\n\n/)) await expect(who.getByText(p, { exact: true })).toBeVisible();
          await expect(who.locator('img[src*="about-who"]')).toHaveCount(3);
          await expect(who.getByText(cms.whoWeAre.highlights![0].text!)).toHaveCount(0); // not in the design

          // Accountability: heading, intro, one pill per item.
          const acc = sectionWith(page, 2, cms.accountability.heading!);
          await acc.scrollIntoViewIfNeeded();
          await expect(acc.getByText(cms.accountability.intro!, { exact: true })).toBeVisible();
          await expect(acc.locator("ul > li")).toHaveText(cms.accountability.items!.map((i) => i.title!));

          // Scale: heading, description, figures with captions.
          const scale = sectionWith(page, 2, cms.scale.heading!);
          await scale.scrollIntoViewIfNeeded();
          await expect(scale.getByText(cms.scale.description!, { exact: true })).toBeVisible();
          await expect(scale.locator("dt")).toHaveText(cms.scale.items!.map((i) => i.label!));
          await expect(scale.locator("dd")).toHaveCount(cms.scale.items!.length);

          // Credentials: the CMS badge artwork, one image per credential.
          const cred = sectionWith(page, 2, cms.credentials.heading!);
          await cred.scrollIntoViewIfNeeded();
          await expect(cred.getByText(cms.credentials.description!, { exact: true })).toBeVisible();
          await expect(cred.locator("img")).toHaveCount(cms.credentials.items!.length);
          for (const [i, item] of cms.credentials.items!.entries()) {
            await expect(cred.locator("img").nth(i)).toHaveAttribute("alt", item.logo!.node.altText);
          }

          // Vision: heading, statement, the mission pillar led by its title; composition intact.
          const vision = sectionWith(page, 2, cms.vision.heading!);
          await vision.scrollIntoViewIfNeeded();
          await expect(vision.getByText(cms.vision.statement!, { exact: true })).toBeVisible();
          await expect(vision.locator("p span")).toContainText(cms.vision.pillars![0].title!);
          await expect(vision.getByTestId("about-vision-capsule")).toBeAttached();
          // About AFTER Group 15 (636:23307): two crosses.
          await expect(vision.getByTestId("about-vision-cross")).toHaveCount(2);

          // Capability: heading, intro, figure over caption.
          const cap = sectionWith(page, 2, cms.capability.heading!);
          await cap.scrollIntoViewIfNeeded();
          await expect(cap.getByText(cms.capability.intro!, { exact: true })).toBeVisible();
          await expect(cap.locator("dt")).toHaveText(cms.capability.items!.map((i) => i.description!));

          // Leadership: the CMS `group` places each member in one of two boxes.
          const lead = sectionWith(page, 2, cms.leadership.heading!);
          await lead.scrollIntoViewIfNeeded();
          await expect(lead.getByText(cms.leadership.intro!, { exact: true })).toBeVisible();
          const members = cms.leadership.members!;
          await expect(lead.locator("img")).toHaveCount(members.length);
          for (const m of members.slice(0, 3)) {
            await expect(lead.getByText(m.name!, { exact: true })).toBeVisible();
            await expect(lead.getByText(m.role!, { exact: true }).first()).toBeVisible();
          }
          // Only the first member's photo is flagged as a cut-out; the others stay circular.
          await expect(lead.locator(CUTOUT)).toHaveCount(1);
          await expect(lead.locator(CUTOUT)).toHaveAttribute("alt", members[0].name!);
          await expect(lead.locator("img.object-cover")).toHaveCount(members.length - 1);
          await expect(lead.locator("svg rect")).toHaveCount(2);
          await expect(lead.getByText(label.leadership.boardLabel, { exact: true })).toBeVisible();
          await expect(lead.getByText(label.leadership.executiveLabel, { exact: true })).toBeVisible();
          // Board of five; then the CEO (6th) alone above the four executives, including the
          // "CEO Office" strategist who must not take the CEO's place.
          const rows = lead.locator("[data-leadership-row]");
          await expect(rows.nth(0).locator("p.font-bold")).toHaveText(members.slice(0, 5).map((m) => m.name!));
          await expect(rows.nth(1).locator("p.font-bold")).toHaveText(members.slice(6).map((m) => m.name!));

          // Closing CTA: copy and both buttons, localised internal routes.
          const band = sectionWith(page, 3, cms.closingCta.heading!);
          await band.scrollIntoViewIfNeeded();
          await expect(band.getByText(cms.closingCta.description!, { exact: true })).toBeVisible();
          await expect(band.getByRole("link", { name: cms.closingCta.primaryLabel! })).toHaveAttribute("href", `/${locale}${cms.closingCta.primaryUrl}`);
          await expect(band.getByRole("link", { name: cms.closingCta.secondaryLabel! })).toHaveAttribute("href", `/${locale}${cms.closingCta.secondaryUrl}`);

          expect(await overflow(page)).toBe(0);
          expect(consoleErrors).toEqual([]); // includes hydration errors
        });
      }
    }
  });
}

test.describe("About media", () => {
  test("every CMS image loads through the optimizer and nothing is broken", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/about");
    await waitForHydration(page);
    // Scroll the whole page so lazy images load.
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 700) await scrollToY(page, y);
    await scrollToY(page, 0);
    const broken = await page.evaluate(async () => {
      const imgs = [...document.querySelectorAll<HTMLImageElement>("main img")];
      await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; }))));
      return imgs.filter((i) => i.getAttribute("loading") !== "lazy" || i.complete).filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src);
    });
    expect(broken).toEqual([]);
  });
});

test.describe("About hero video and motion", () => {
  test("reduced motion: the footage never plays", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/en/about");
    await waitForHydration(page);
    const video = page.getByTestId("about-hero-video");
    await expect(video).toHaveJSProperty("paused", true);
    await page.waitForTimeout(500); // a play() would have started by now
    await expect(video).toHaveJSProperty("paused", true);
  });

  test("motion allowed: headings reveal on scroll and the page settles without overflow", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/about");
    await waitForHydration(page);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 600) await scrollToY(page, y);
    const h2 = page.locator("main h2");
    expect(await h2.count()).toBeGreaterThanOrEqual(8);
    for (const el of await h2.all()) {
      await el.scrollIntoViewIfNeeded();
      await expect(el).toBeVisible();
      await expect.poll(() => el.evaluate((n) => Math.min(...[...n.querySelectorAll("span")].map((s) => Number(getComputedStyle(s).opacity))))).toBeGreaterThan(0.99);
    }
    expect(await overflow(page)).toBe(0);
  });
});

test.describe("About leadership biography", () => {
  for (const locale of locales) {
    test(`${locale}: opens from the card, traps focus, locks scroll and restores it`, async ({ page, consoleErrors }) => {
      const cms = aboutFixture(locale);
      const t = messages[locale].AboutPage.leadership;
      const member = cms.leadership.members![0];
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/${locale}/about`);
      await waitForHydration(page);

      const lead = sectionWith(page, 2, cms.leadership.heading!);
      const triggers = lead.getByRole("button");
      await expect(triggers).toHaveCount(1); // only the member with a biography
      const trigger = lead.getByRole("button", { name: t.viewBiographyOf.replace("{name}", member.name!) });
      const overflowStyle = () => page.evaluate(() => getComputedStyle(document.documentElement).overflowY);
      const before = await overflowStyle();

      await trigger.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", { name: member.name! });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("listitem")).toHaveCount(2);
      await expect(dialog.locator(CUTOUT)).toHaveCount(1); // the same portrait as on the card
      await expect(dialog.getByRole("button", { name: t.close })).toBeFocused();
      expect(await overflowStyle()).toBe("hidden");
      await page.keyboard.press("Tab");
      await expect(dialog.getByRole("region", { name: t.biography })).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(dialog.getByRole("button", { name: t.close })).toBeFocused();

      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(trigger).toBeFocused();
      expect(await overflowStyle()).toBe(before);

      // The whole card is the button's hit area: a click on the portrait opens it too.
      await trigger.scrollIntoViewIfNeeded();
      const card = await trigger.locator("xpath=..").boundingBox();
      await page.mouse.click(card!.x + card!.width / 2, card!.y + 60);
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: t.close }).click();
      await expect(dialog).toHaveCount(0);
      expect(await overflow(page)).toBe(0);
      expect(consoleErrors).toEqual([]);
    });
  }
});
