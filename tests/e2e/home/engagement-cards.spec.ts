import { test, expect, waitForHydration } from "../support/fixtures";
import { messages } from "../support/messages";
import { scrollElementTo } from "../support/motion";

/**
 * Home › "Three ways to engage": the designer photos fill their cards, the text
 * stays above the people, and the copy and CTA destinations are unchanged.
 */
const widths = [1440, 1280, 1024, 768, 390, 320];
/** Top of the highest head in each 1200x1600 photo, in source pixels. */
const headTop: Record<string, number> = { clients: 636, vendors: 607, partners: 572 };

for (const locale of ["en", "ar"] as const) {
  test(`${locale}: photos fill the cards, text stays clear, CTAs keep their targets`, async ({ page, consoleErrors }) => {
    const { pillars } = messages[locale].HomeV1.threeWays;
    await page.goto(`/${locale}`);
    await waitForHydration(page);
    const cards = page.locator("article").filter({ has: page.locator("img[src*='clients-vendors-partners']") });
    await expect(cards).toHaveCount(3);

    for (const [i, pillar] of pillars.entries()) {
      const card = cards.nth(i);
      await expect(card.getByRole("heading", { level: 3 })).toHaveText(pillar.title);
      await expect(card.getByText(pillar.description, { exact: true })).toBeVisible();
      await expect(card.getByRole("img", { name: pillar.imageAlt, exact: true })).toHaveCount(1);
      await expect(card.getByRole("link", { name: pillar.cta })).toHaveAttribute("href", `/${locale}${pillar.href}`);
    }

    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const [i, pillar] of pillars.entries()) {
        const card = cards.nth(i);
        await scrollElementTo(page, card, 100);
        const photo = card.locator("img[src*='clients-vendors-partners']");
        await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
        const m = await card.evaluate((el, head) => {
          const box = el.getBoundingClientRect();
          const img = el.querySelector("img")!.getBoundingClientRect();
          const text = el.querySelector("p")!.getBoundingClientRect();
          const scale = Math.max(img.width / 1200, img.height / 1600);
          return {
            // Inside the 1px border on every side.
            fills: Math.abs(img.width - box.width) <= 2.5 && Math.abs(img.height - box.height) <= 2.5,
            clearance: img.top + head * scale - text.bottom,
          };
        }, headTop[pillar.id]);
        expect(m.fills, `${pillar.id} @${width}: photo fills the card`).toBe(true);
        expect(m.clearance, `${pillar.id} @${width}: text above the heads`).toBeGreaterThanOrEqual(8);
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `no horizontal overflow @${width}`).toBe(0);
    }
    expect(consoleErrors).toEqual([]);
  });
}
