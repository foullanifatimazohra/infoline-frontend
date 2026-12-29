import type { Page } from "@playwright/test";
import { test, expect } from "../support/fixtures";
import { ContactPage, applicant } from "../support/contact";
import { inquiry, mockApply, mockSubmitInquiry, reply } from "../support/network";
import { type Locale } from "../support/messages";
import { careersFixture } from "../support/careers";

/**
 * Careers applications: the Contact form's careers route posts multipart to REST
 * /apply with the CV (Forms API v1.4.0). Everything runs against mocks.
 */
const PHONE = "+968 9000 0000";
const cv = { name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test") };

async function openForm(page: Page, locale: Locale = "en") {
  const contact = new ContactPage(page, locale);
  await contact.goto("?route=careers");
  return { contact, f: contact.copy.form, submit: contact.submitButton("careers") };
}

async function fill({ contact, f }: Awaited<ReturnType<typeof openForm>>, file: typeof cv = cv) {
  await contact.name.fill(applicant.name);
  await contact.personalEmail.fill(applicant.email);
  await contact.field(f.phone).fill(PHONE);
  await contact.field(f.cv).setInputFiles(file);
}

test.describe("careers page", () => {
  test("the general-application CTA keeps the CMS destination", async ({ page }) => {
    const cta = careersFixture("en").closingCta;
    await page.goto("/en/careers");
    await expect(page.locator("main").getByRole("link", { name: cta.primaryLabel! })).toHaveAttribute("href", `/en${cta.primaryUrl}`);
  });

  // PQA-033 originally rendered every Apply as a disabled button. Since a111f76 a role with a CMS
  // `portalUrl` shows a working external link; only a role without a valid URL keeps the unavailable control.
  test("vacancy Apply actions are working portal links (or an unavailable button when the CMS gives no URL)", async ({ page }) => {
    await page.goto("/en/careers");
    await expect(page.locator('main a[href*="#apply"]')).toHaveCount(0);
    // Vacancies are CMS-driven (the stub serves one role), so count what renders, not the static copy.
    const count = await page.locator("#vacancies ul > li").count();
    expect(count).toBeGreaterThan(0);
    const rows = page.locator("#vacancies ul > li");
    let links = 0;
    for (let i = 0; i < count; i++) {
      const link = rows.nth(i).locator("a[target=\"_blank\"]");
      if (await link.count()) {
        links++;
        await expect(link).toHaveAttribute("href", /^https?:\/\//);
        await expect(link).toHaveAttribute("rel", "noopener noreferrer");
      } else {
        await expect(rows.nth(i).getByRole("button", { name: /^Apply/ })).toBeDisabled();
      }
    }
    expect(links).toBeGreaterThan(0);
  });
});

for (const locale of ["en", "ar"] as const) {
  test.describe(`contact form — careers route (${locale})`, () => {
    test("the deep link opens an application form without Organisation, Work email or Country", async ({ page }) => {
      const { contact, f, submit } = await openForm(page, locale);
      await expect(contact.routeCard("careers")).toHaveAttribute("aria-pressed", "true");
      for (const label of [f.name, f.email, f.phone, f.roleInterest, f.cv, f.messageOptional]) {
        await expect(contact.field(label)).toBeVisible();
      }
      for (const label of [f.organisation, f.workEmail, f.country]) await expect(contact.field(label)).toHaveCount(0);
      await expect(submit).toBeEnabled();
      // Media enquiries are not asked for a CV: they get the contact address.
      await expect(contact.form.getByRole("link", { name: "connect@infoline.om" })).toHaveAttribute("href", "mailto:connect@infoline.om");
      await expect(contact.routeCard("careers")).toContainText("connect@infoline.om");
    });

    test("posts multipart to /apply once, and never an inquiry", async ({ page }) => {
      const graphql = await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
      const api = await mockApply(page, reply.payload(inquiry.stored()));
      const form = await openForm(page, locale);
      await fill(form);
      await form.contact.field(form.f.roleInterest).fill("Quality analyst");

      api.hold();
      await form.submit.dblclick();
      await expect(form.contact.form.getByRole("button", { name: form.f.submitting })).toBeDisabled();
      api.release();

      await expect(form.contact.successHeading("careers")).toBeVisible();
      expect(api.requests).toHaveLength(1);
      expect(api.last()?.contentType).toMatch(/^multipart\/form-data; boundary=/);
      expect(api.last()?.fields).toEqual({
        name: applicant.name,
        email: applicant.email,
        phone: PHONE,
        position: "Quality analyst",
        message: "",
        website: "",
        turnstileToken: "",
      });
      expect(api.last()?.files).toEqual({ cv: "cv.pdf" });
      expect(await graphql.fetchCalls()).toBe(0);
    });

    test("an empty submit and unusable files are explained and send nothing", async ({ page }) => {
      const api = await mockApply(page, reply.payload(inquiry.stored()));
      const form = await openForm(page, locale);
      const { contact, f, submit } = form;
      await submit.click();
      for (const key of ["name", "personalEmail", "phone", "cv"] as const) await expect(contact.error(f.errors[key])).toBeVisible();

      await fill(form, { name: "photo.jpg", mimeType: "image/jpeg", buffer: Buffer.from("x") });
      await submit.click();
      await expect(contact.error(f.errors.cvType)).toBeVisible();
      await contact.field(f.cv).setInputFiles({ ...cv, buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
      await submit.click();
      await expect(contact.error(f.errors.cvSize)).toBeVisible();
      expect(api.requests).toHaveLength(0);
    });

    test("maps a server error on the CV to our copy and allows a corrected resubmit", async ({ page }) => {
      const api = await mockApply(
        page,
        reply.payload(inquiry.fieldErrors([{ field: "cv", message: "A CV is required." }])),
        reply.payload(inquiry.stored()),
      );
      const form = await openForm(page, locale);
      await fill(form);
      await form.submit.click();
      await expect(form.contact.error(form.f.errors.cv)).toBeVisible();
      await expect(page.getByText("A CV is required.")).toHaveCount(0);

      await form.contact.field(form.f.cv).setInputFiles({ ...cv, name: "cv.docx" });
      await form.submit.click();
      await expect(form.contact.successHeading("careers")).toBeVisible();
      expect(api.requests).toHaveLength(2);
    });
  });
}

test.describe("contact form — careers failures", () => {
  const failures = [
    ["rate limit (422, no field errors)", reply.payload(inquiry.rateLimited())],
    ["HTTP 500", reply.http(500)],
    ["network failure", reply.networkError()],
  ] as const;
  for (const [label, failure] of failures) {
    test(`shows the general error on ${label} and keeps the form`, async ({ page }) => {
      await mockApply(page, failure);
      const form = await openForm(page);
      await fill(form);
      await form.submit.click();
      await expect(form.contact.generalError).toBeVisible();
      await expect(form.submit).toBeEnabled();
      await expect(form.contact.name).toHaveValue(applicant.name);
      await expect(form.contact.form.getByText("cv.pdf")).toBeVisible();
    });
  }

  test("forwards a bot-filled honeypot value", async ({ page }) => {
    const api = await mockApply(page, reply.payload(inquiry.stored({ entryId: 0 })));
    const form = await openForm(page);
    await fill(form);
    await form.contact.honeypot.fill("https://spam.example", { force: true });
    await form.submit.click();
    await expect(form.contact.successHeading("careers")).toBeVisible();
    expect(api.last()?.fields.website).toBe("https://spam.example");
  });
});

test("a menu link opens its form while already on Contact", async ({ page }) => {
  const contact = new ContactPage(page);
  await contact.goto();
  for (const route of ["vendor", "project"] as const) {
    // Same client navigation a menu <Link> makes; the stub menus have no `?route=` item.
    await page.evaluate(
      (href) => (window as unknown as { next: { router: { push(h: string): void } } }).next.router.push(href),
      `/en/contact?route=${route}`,
    );
    await expect(contact.routeCard(route)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#enquiry")).toBeInViewport();
  }
});
