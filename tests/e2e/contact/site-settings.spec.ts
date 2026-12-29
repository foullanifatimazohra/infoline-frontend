import { test, expect } from "../support/fixtures";
import { ContactPage } from "../support/contact";
import { locales, messages } from "../support/messages";

// Values served by the CMS stub (tests/support/cms-stub/fixtures.mjs `siteSettings`),
// which mirrors the live `siteSettings.siteGlobal` shape.
const EMAIL = "connect@infoline.om";
const PHONE = "+968 2416 2626";
const SOCIAL_URLS: Record<string, string> = {
  linkedin: "https://www.linkedin.com/company/infolineoman/",
  x: "https://twitter.com/infoline_om",
  instagram: "https://www.instagram.com/infoline.om/",
  facebook: "https://www.facebook.com/InfolineOm/",
  youtube: "https://www.youtube.com/@Infoline_OM",
};

// Approved platforms and order: Contact "Follow us" LinkedIn, X, Facebook (Figma 636:21503);
// Footer X, LinkedIn, Facebook (636:22767) plus Instagram (client review item 20). YouTube is not shown.
const SCOPES = [
  { name: "contact rail", locator: (page: import("@playwright/test").Page) => page.locator("#enquiry"), order: ["linkedin", "x", "facebook"] },
  { name: "footer", locator: (page: import("@playwright/test").Page) => page.locator("footer"), order: ["x", "linkedin", "facebook", "instagram"] },
] as const;

const viewports = [
  { name: "1440", width: 1440, height: 900 },
  { name: "390", width: 390, height: 844 },
] as const;

for (const locale of locales) {
  const labels: Record<string, string> = messages[locale].Footer.socialLabels;

  for (const vp of viewports) {
    test(`site settings: contact page and footer (${locale}, ${vp.name})`, async ({ page }, info) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      const contact = new ContactPage(page, locale);
      await contact.goto();

      // Contact details come from the CMS; Fax is gone.
      const rail = page.locator("#enquiry");
      await expect(rail.getByRole("link", { name: EMAIL }).first()).toHaveAttribute(
        "href",
        `mailto:${EMAIL}`,
      );
      await expect(rail.getByRole("link", { name: PHONE })).toHaveAttribute("href", "tel:+96824162626");
      await expect(page.locator("body")).not.toContainText(/\bfax\b|فاكس/i);

      // Each approved platform points at its CMS URL, in the approved order; every other platform is absent.
      for (const scope of SCOPES) {
        const root = scope.locator(page);
        for (const platform of scope.order) {
          const link = root.getByRole("link", { name: labels[platform], exact: true });
          await expect(link).toHaveAttribute("href", SOCIAL_URLS[platform]);
          await expect(link).toHaveAttribute("rel", /noopener/);
        }
        for (const platform of Object.keys(SOCIAL_URLS).filter((p) => !(scope.order as readonly string[]).includes(p))) {
          await expect(root.getByRole("link", { name: labels[platform], exact: true }), `${scope.name}: ${platform}`).toHaveCount(0);
        }
        const shown = await root
          .locator("a[href]")
          .evaluateAll((as, urls) => as.map((a) => a.getAttribute("href")).filter((h) => urls.includes(h as string)), Object.values(SOCIAL_URLS));
        expect(shown, `${scope.name} order`).toEqual(scope.order.map((p) => SOCIAL_URLS[p]));
      }
      // No placeholder social links anywhere.
      await expect(page.locator('footer a[href="#"], #enquiry a[href="#"]')).toHaveCount(0);

      // Direction and overflow.
      await expect(page.locator("html")).toHaveAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      // Evidence for the visual review: the contact rail and the footer, after reveal.
      await rail.getByRole("heading", { name: messages[locale].ContactPage.sidebar.social.title }).scrollIntoViewIfNeeded();
      await page.waitForTimeout(700);
      await page.screenshot({ path: info.outputPath(`rail-${locale}-${vp.name}.png`) });
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(900);
      await page.screenshot({ path: info.outputPath(`footer-${locale}-${vp.name}.png`) });
    });
  }
}
