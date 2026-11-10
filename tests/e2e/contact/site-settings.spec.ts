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

      // Every supported platform, in the contact rail and in the footer, points at its CMS URL.
      for (const scope of [rail, page.locator("footer")]) {
        for (const [platform, url] of Object.entries(SOCIAL_URLS)) {
          const link = scope.getByRole("link", { name: labels[platform], exact: true });
          await expect(link).toHaveAttribute("href", url);
          await expect(link).toHaveAttribute("rel", /noopener/);
        }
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
