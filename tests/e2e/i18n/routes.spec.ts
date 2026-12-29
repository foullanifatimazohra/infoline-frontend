import { test, expect } from "../support/fixtures";
import { footerGroups, headerLabels } from "../support/menus";
import { dirFor, locales, messages } from "../support/messages";

/** Locale-stripped public routes (mirrors app/sitemap.ts while Case Studies are hidden). */
const ROUTES = [
  "",
  "/about",
  "/solutions",
  "/industries",
  "/insights",
  "/careers",
  "/contact",
  "/blog",
];

test.describe("route smoke", () => {
  for (const locale of locales) {
    for (const path of ROUTES) {
      test(`/${locale}${path} renders with layout, direction and SEO links`, async ({
        page,
        baseURL,
      }) => {
        const response = await page.goto(`/${locale}${path}`);
        expect(response?.status()).toBe(200);

        const html = page.locator("html");
        await expect(html).toHaveAttribute("lang", locale);
        await expect(html).toHaveAttribute("dir", dirFor(locale));

        // Exactly one page heading.
        await expect(page.locator("main h1")).toHaveCount(1);
        await expect(page.locator("main h1")).not.toBeEmpty();

        // Header (desktop nav) and footer from the shared layout.
        const nav = page.locator("header nav");
        for (const label of headerLabels(locale)) {
          await expect(nav.getByRole("link", { name: label, exact: true })).toBeVisible();
        }
        const footer = page.locator("footer");
        for (const column of footerGroups(locale)) {
          await expect(footer.getByText(column.title, { exact: true })).toBeAttached();
        }

        // Canonical + hreflang come from lib/site localeAlternates.
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
          "href",
          `${baseURL}/${locale}${path}`,
        );
        for (const l of locales) {
          await expect(page.locator(`link[rel="alternate"][hreflang="${l}"]`)).toHaveAttribute(
            "href",
            `${baseURL}/${l}${path}`,
          );
        }
        await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
          "href",
          `${baseURL}/en${path}`,
        );
      });
    }
  }
});

test.describe("home page content", () => {
  for (const locale of locales) {
    test(`/${locale} shows the localized title and hero`, async ({ page }) => {
      await page.goto(`/${locale}`);
      await expect(page).toHaveTitle(messages[locale].Metadata.title);
      await expect(page.locator("main h1")).toBeVisible();
      await expect(page.locator("main section").first()).toBeVisible();
    });
  }
});

test.describe("Arabic heading leading (PQA-025)", () => {
  // Tajawal needs ~1.32 leading for marks above/below the line; English keeps
  // its Latin ratios. Home h1 56/70 and Industries h1 48/56 at desktop width.
  const ratio = (page: import("@playwright/test").Page) =>
    page.locator("main h1").evaluate((h) => {
      const cs = getComputedStyle(h);
      return parseFloat(cs.lineHeight) / parseFloat(cs.fontSize);
    });
  const cases = [
    { path: "", en: 70 / 56 },
    { path: "/industries", en: 56 / 48 },
  ];

  for (const { path, en } of cases) {
    test(`/ar${path || "/"} h1 uses 1.32 leading; /en${path} keeps ${en.toFixed(2)}`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`/ar${path}`);
      expect(await ratio(page)).toBeCloseTo(1.32, 2);
      await page.goto(`/en${path}`);
      expect(await ratio(page)).toBeCloseTo(en, 2);
    });
  }
});

test.describe("legacy /home-1 alias", () => {
  test("renders the homepage but is noindex and canonicalises to /en", async ({ page, baseURL }) => {
    const response = await page.goto("/en/home-1");
    expect(response?.status()).toBe(200);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `${baseURL}/en`);
  });
});

test.describe("locale resolution", () => {
  test("bare / redirects to the default locale for an English browser", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
  });

  // English is the confirmed default: neither the browser language nor a stored
  // locale cookie may send the bare root anywhere else (localeDetection: false).
  test("bare / redirects to /en for an Arabic Accept-Language", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, locale: "ar-OM" });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await context.close();
  });

  test("bare / redirects to /en even with an NEXT_LOCALE=ar cookie", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, locale: "ar-OM" });
    await context.addCookies([{ name: "NEXT_LOCALE", value: "ar", url: baseURL! }]);
    const page = await context.newPage();
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
    await context.close();
  });

  test("explicit /ar still serves Arabic (RTL) for an English browser", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, locale: "en-US" });
    const page = await context.newPage();
    await page.goto("/ar");
    await expect(page).toHaveURL(/\/ar$/);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await context.close();
  });

  test("unprefixed paths redirect into the default locale", async ({ page }) => {
    await page.goto("/about");
    await expect(page).toHaveURL(/\/en\/about$/);
  });

  for (const locale of locales) {
    for (const path of ["/this-route-does-not-exist", "/solutions/nope", "/case-studies"]) {
      test(`/${locale}${path} answers 404 with the server-rendered, noindex error page`, async ({ page, request }) => {
        const raw = await request.get(`/${locale}${path}`);
        expect(raw.status()).toBe(404);
        const html = await raw.text();
        expect(html).toContain(`<html lang="${locale}"`);
        expect(html).toMatch(/<h1/);
        expect(html).not.toContain("<article");

        const response = await page.goto(`/${locale}${path}`);
        expect(response?.status()).toBe(404);
        await expect(page).toHaveURL(new RegExp(`/${locale}${path}$`));
        await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
        await expect(page.locator("main h1, h1").first()).toBeVisible();
        await expect(page.locator("header")).toBeVisible();
        await expect(page.locator("footer")).toBeAttached();
      });
    }
  }

  test("unknown blog slugs render a noindex soft 404 linking back to the blog", async ({
    page,
  }) => {
    const response = await page.goto("/en/blog/no-such-post");
    expect(response?.status()).toBe(200);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator("main h1")).toHaveText(
      messages.en.Blog.page.single.notFoundTitle,
    );
    await expect(
      page.getByRole("link", { name: messages.en.Blog.page.single.notFoundCta }),
    ).toHaveAttribute("href", "/en/blog");
  });
});
