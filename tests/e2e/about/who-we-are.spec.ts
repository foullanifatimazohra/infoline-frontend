import { test, expect, waitForHydration } from "../support/fixtures";
import { messages, dirFor } from "../support/messages";
import { aboutFixture } from "../support/about";

/**
 * About › "Who we are" — copy plus the three-window photo composition
 * (outer windows high, middle window offset down). Per Figma (d697a8b) one
 * horizontally mirrored photo runs continuously across the three windows.
 */
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
];

for (const locale of ["en", "ar"] as const) {
  const cms = aboutFixture(locale).whoWeAre;
  const copy = { eyebrow: messages[locale].AboutPage.whoWeAre.eyebrow, paragraphs: cms.body.split(/\n\n/) };
  const heading = cms.heading;

  for (const vp of viewports) {
    test(`${locale} / ${vp.name}: Who we are copy, photo composition, no overflow`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto(`/${locale}/about`);
      await waitForHydration(page);
      expect(await page.evaluate(() => window.innerWidth)).toBe(vp.width);
      expect(await page.evaluate(() => document.documentElement.dir)).toBe(dirFor(locale));

      const h2 = page.getByRole("heading", { level: 2, name: heading });
      await h2.scrollIntoViewIfNeeded();
      await expect(h2).toBeVisible();
      const section = page.locator("section", { has: h2 });
      await expect(section.getByText(copy.eyebrow, { exact: true })).toBeVisible();
      await expect(section.getByText(copy.paragraphs[0], { exact: true })).toBeVisible();

      // Three slices of one photo, left to right in physical order.
      const imgs = section.locator('img[src*="about-who"]');
      await expect(imgs).toHaveCount(3);
      await imgs.last().scrollIntoViewIfNeeded();
      const slices = await imgs.evaluateAll((els) =>
        els.map((el) => {
          const img = el.getBoundingClientRect();
          const win = el.parentElement!.parentElement!.getBoundingClientRect();
          return {
            imgLeft: img.left,
            imgW: img.width,
            winW: win.width,
            winH: win.height,
            mirrored: getComputedStyle(el.parentElement!).transform,
            loaded: (el as HTMLImageElement).naturalWidth > 0,
          };
        }),
      );
      const [left, mid, right] = slices;
      expect(slices.every((s) => s.loaded)).toBe(true);
      // One continuous photo: every slice holds the same full-width image,
      // shifted back by its own window offset, so all three share one origin and
      // width (a stitched or re-shifted composition would break this).
      expect(Math.abs(mid.imgLeft - left.imgLeft)).toBeLessThan(2);
      expect(Math.abs(right.imgLeft - mid.imgLeft)).toBeLessThan(2);
      expect(Math.abs(mid.imgW - left.imgW)).toBeLessThan(2);
      expect(Math.abs(right.imgW - left.imgW)).toBeLessThan(2);
      // Figma About AFTER Union 636:23188: the photo box is the 519-wide Union
      // over 167-wide windows. The photo is the Figma render itself, so it is
      // not mirrored (a static flip, not motion; mirroring would invert the design).
      expect(Math.abs(left.imgW - (519 / 167) * left.winW)).toBeLessThan(2);
      expect(slices.every((s) => !s.mirrored.startsWith("matrix(-1,"))).toBe(true);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}
