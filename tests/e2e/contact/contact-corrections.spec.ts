import { test, expect } from "../support/fixtures";
import { ContactPage, type RouteId } from "../support/contact";
import { locales, messages } from "../support/messages";

// Client-approved wording, written out here so a locale edit cannot change it unnoticed.
const APPROVED = {
  en: {
    question: "Tell us about the partnership you have in mind",
    button: "Send partnership request",
    privacy: "Privacy Policy",
    cards: [],
  },
  ar: {
    question: "حدّثنا عن الشراكة التي تفكرون فيها",
    button: "إرسال طلب الشراكة",
    privacy: "سياسة الخصوصية",
    cards: [
      ["للموردين", "عرّف فريق المشتريات بشركتك وخدماتك أو منتجاتك، وأرفق ملف الشركة وقدراتها التشغيلية ونطاق حضورها في سلطنة عُمان بالإضافة إلى بيانات التواصل"],
      ["للشراكات التقنية والاستراتيجية", "إذا كانت منصتكم أو إمكاناتكم تكمل محفظة إنفولاين، فلنستكشف الفرصة معًا"],
    ],
  },
} as const;

const ROUTES: RouteId[] = ["service", "project", "vendor", "careers"];
const PLACE_ID = "ChIJKVIkJgDjjT4RuNfCnJlSDzA";
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
] as const;

for (const locale of locales) {
  const approved = APPROVED[locale];

  test(`/${locale}: only the Partnership form has the partnership question and button`, async ({ page }) => {
    const contact = new ContactPage(page, locale);
    await contact.goto();
    for (const route of ROUTES) {
      await contact.chooseRoute(route);
      const count = route === "project" ? 1 : 0;
      await expect(contact.field(approved.question)).toHaveCount(count);
      await expect(contact.form.getByRole("button", { name: approved.button, exact: true })).toHaveCount(count);
      await expect(contact.submitButton(route)).toBeEnabled();
    }
  });

  for (const vp of viewports) {
    test(`/${locale}: privacy link, cards and map (${vp.name})`, async ({ page, context }, info) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const contact = new ContactPage(page, locale);
      await contact.goto();

      const cards = page.locator("main button[aria-pressed]");
      await expect(cards).toHaveCount(4);
      for (const [name, description] of approved.cards) {
        const card = cards.filter({ hasText: description });
        // The approved name is the bold title, shown once (strict mode fails on a repeat).
        await expect(card.getByText(name, { exact: true })).toBeVisible();
        await expect(card.getByText(name, { exact: true })).toHaveCSS("font-weight", "700");
        await expect(card.getByText(description, { exact: true })).toBeVisible();
      }
      // Every other card keeps its small label above the title.
      await expect(cards.locator("span.font-medium")).toHaveCount(4 - approved.cards.length);
      // No card clips its text, and no card text leaves its card.
      const clipped = await cards.evaluateAll((els) =>
        els.filter((c) => {
          const box = c.getBoundingClientRect();
          return (
            c.scrollWidth > c.clientWidth ||
            c.scrollHeight > c.clientHeight ||
            [...c.querySelectorAll("span")].some((s) => {
              const b = s.getBoundingClientRect();
              return b.left < box.left || b.right > box.right || b.top < box.top || b.bottom > box.bottom;
            })
          );
        }).length,
      );
      expect(clipped).toBe(0);
      await cards.first().scrollIntoViewIfNeeded();
      await page.screenshot({ path: info.outputPath(`cards-${locale}-${vp.name}.png`) });

      for (const route of ROUTES) {
        await contact.chooseRoute(route);
        const link = contact.form.getByRole("link", { name: approved.privacy, exact: true });
        const submit = contact.submitButton(route);
        await expect(submit).toBeVisible();
        await expect(link).toHaveCount(1);
        await expect(link).toHaveAttribute("href", `/${locale}/privacy-policy`);
        const [l, s, f] = [await link.boundingBox(), await submit.boundingBox(), await contact.form.boundingBox()];
        const gap = s!.y - (l!.y + l!.height);
        expect(gap).toBeGreaterThanOrEqual(8);
        expect(gap).toBeLessThanOrEqual(24);
        // Both start at the reading edge of the form.
        const start = (b: typeof l) => (locale === "ar" ? f!.x + f!.width - (b!.x + b!.width) : b!.x - f!.x);
        expect(Math.abs(start(l) - start(s))).toBeLessThanOrEqual(1);
        await expect(contact.form.locator('input[type="checkbox"]')).toHaveCount(0);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(0);
      }
      await contact.form.screenshot({ path: info.outputPath(`form-${locale}-${vp.name}.png`) });

      // Map: same image and height, opens the office listing in a new tab by click and by keyboard.
      const map = page.getByRole("link", { name: messages[locale].ContactPage.sidebar.office.mapLink, exact: true });
      await map.scrollIntoViewIfNeeded();
      expect((await map.boundingBox())!.height).toBe(171);
      await expect.poll(() => map.locator("img").evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
      await map.screenshot({ path: info.outputPath(`map-${locale}-${vp.name}.png`) });
      await context.route("https://www.google.com/**", (route) => route.fulfill({ body: "maps" }));
      for (const open of [() => map.click(), async () => { await map.focus(); await page.keyboard.press("Enter"); }]) {
        const [popup] = await Promise.all([context.waitForEvent("page"), open()]);
        await popup.waitForURL(/google/);
        const url = new URL(popup.url());
        expect(url.origin + url.pathname).toBe("https://www.google.com/maps/search/");
        expect(url.searchParams.get("query_place_id")).toBe(PLACE_ID);
        expect(url.searchParams.get("hl")).toBe(locale);
        await popup.close();
      }
      await expect(page).toHaveURL(/\/contact/);
    });
  }

  test(`/${locale}: the privacy link opens the policy in the same language and keeps the form`, async ({ page, context }) => {
    const contact = new ContactPage(page, locale);
    await contact.goto();
    await contact.name.fill("Jane Smith");
    const [popup] = await Promise.all([
      context.waitForEvent("page"),
      contact.form.getByRole("link", { name: approved.privacy, exact: true }).click(),
    ]);
    await popup.waitForLoadState();
    expect(new URL(popup.url()).pathname).toBe(`/${locale}/privacy-policy`);
    await expect(popup.locator("html")).toHaveAttribute("lang", locale);
    await expect(popup.getByRole("heading", { level: 1 })).toHaveText(approved.privacy);
    await expect(contact.name).toHaveValue("Jane Smith");
  });
}
