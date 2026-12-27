import { test, expect, waitForHydration } from "../support/fixtures";
import { messages } from "../support/messages";

/**
 * Home › "What changes with Infoline": from lg the three columns share their row
 * tracks, so every comparison row starts at the same height in each column even
 * when only some of its cells wrap. Below lg the columns stack.
 */
for (const locale of ["en", "ar"] as const) {
  const copy = messages[locale].HomeV1.whatChanges;

  for (const width of [1440, 1024, 1023, 390]) {
    test(`${locale} @${width}: comparison rows ${width >= 1024 ? "align across columns" : "stack"}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      await waitForHydration(page);

      const heading = page.getByRole("heading", { level: 3, name: copy.columns.impact });
      const lists = page.locator("main > section", { has: heading }).locator("ul");
      await expect(lists).toHaveCount(3);
      // offset* ignores the entrance transform, so no animation can skew the positions.
      const columns = await lists.evaluateAll((uls) =>
        uls.map((ul) =>
          [...ul.querySelectorAll("li")].map((li) => {
            let top = 0;
            for (let el: HTMLElement | null = li; el; el = el.offsetParent as HTMLElement | null) top += el.offsetTop;
            return { text: li.textContent, top, bottom: top + li.offsetHeight };
          }),
        ),
      );

      const keys = ["without", "with", "impact"] as const;
      expect(columns.map((c) => c.map((cell) => cell.text))).toEqual(keys.map((k) => copy.rows.map((r) => r[k])));

      if (width >= 1024) {
        copy.rows.forEach((_, i) => {
          const tops = columns.map((c) => c[i].top);
          expect(Math.max(...tops) - Math.min(...tops), `row ${i + 1} tops ${tops}`).toBeLessThanOrEqual(1);
          if (i > 0) expect(tops[0]).toBeGreaterThan(Math.max(...columns.map((c) => c[i - 1].bottom)));
        });
      } else {
        expect(columns[1][0].top).toBeGreaterThan(columns[0].at(-1)!.bottom);
        expect(columns[2][0].top).toBeGreaterThan(columns[1].at(-1)!.bottom);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }
}
