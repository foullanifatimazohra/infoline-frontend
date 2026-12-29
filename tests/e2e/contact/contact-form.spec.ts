import { test, expect } from "../support/fixtures";
import { ContactPage, applicant } from "../support/contact";
import { inquiry, mockSubmitInquiry, mockVendor, reply } from "../support/network";
import { messages } from "../support/messages";

const en = messages.en.ContactPage.form;
const country = en.countries[0];
const service = messages.en.Solutions.items[0].title;
const serviceMessage = "We need to stabilise a 200-seat contact centre.";

async function fillServiceInquiry(contact: ContactPage) {
  await contact.fillDetails({ ...applicant, country });
  await contact.field(en.service).selectOption(service);
  await contact.field(en.fix).fill(serviceMessage);
}

async function fillProjectInquiry(contact: ContactPage) {
  await contact.chooseRoute("project");
  await contact.fillDetails({ ...applicant, country });
  await contact.field(en.projectType).selectOption(en.projectTypeOptions[0]);
  await contact.form.getByRole("button", { name: en.timelineOptions[0], exact: true }).click();
  await contact.field(en.build).fill("A customer portal integrated with our CRM.");
}

test.describe("contact form — route selection", () => {
  test("defaults to the service route", async ({ page }) => {
    const contact = new ContactPage(page);
    await contact.goto();
    await expect(contact.routeCard("service")).toHaveAttribute("aria-pressed", "true");
    await expect(contact.field(en.service)).toBeVisible();
  });

  test("preselects the route from ?route=", async ({ page }) => {
    const contact = new ContactPage(page);
    await contact.goto("?route=project");
    await expect(contact.routeCard("project")).toHaveAttribute("aria-pressed", "true");
    await expect(contact.field(en.projectType)).toBeVisible();
  });

  test("falls back to the service route for an unknown ?route=", async ({ page }) => {
    const contact = new ContactPage(page);
    await contact.goto("?route=bogus");
    await expect(contact.routeCard("service")).toHaveAttribute("aria-pressed", "true");
  });

  test("swaps the route-specific fields when another card is chosen", async ({ page }) => {
    const contact = new ContactPage(page);
    await contact.goto();
    await contact.chooseRoute("careers");
    await expect(contact.routeCard("careers")).toHaveAttribute("aria-pressed", "true");
    await expect(contact.routeCard("service")).toHaveAttribute("aria-pressed", "false");
    await expect(contact.field(en.roleInterest)).toBeVisible();
    await expect(contact.field(en.service)).toHaveCount(0);
    await expect(contact.submitButton("careers")).toBeVisible();
  });
});

/** Focus and blur each field so the form marks it as touched. */
async function touch(contact: ContactPage, labels: string[]) {
  for (const label of labels) {
    await contact.field(label).focus();
    await contact.field(label).blur();
  }
}

test.describe("contact form — client validation", () => {
  test("[D-8] the first submit of an untouched, empty form is blocked", async ({ page }) => {
    const contact = new ContactPage(page);
    const api = await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
    await contact.goto();

    await contact.submitButton("service").click();
    await expect(contact.error(en.errors.name)).toBeVisible();
    expect(await api.fetchCalls()).toBe(0);
  });

  test("service route: touched empty fields show every required error and block submit", async ({
    page,
  }) => {
    const contact = new ContactPage(page);
    const api = await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
    await contact.goto();
    // Country is pre-filled (see the default-country test), so it is touched
    // but is never an empty required field.
    await touch(contact, [en.name, en.organisation, en.workEmail, en.country, en.service, en.fix]);

    await contact.submitButton("service").click();

    for (const key of ["name", "email", "organisation", "service", "message"] as const) {
      await expect(contact.error(en.errors[key])).toBeVisible();
    }
    await expect(contact.error(en.errors.country)).toHaveCount(0);
    expect(await api.fetchCalls()).toBe(0);
  });

  test("country defaults to Oman and can be changed", async ({ page }) => {
    const contact = new ContactPage(page);
    await contact.goto();

    await expect(contact.country).toHaveValue(country);
    await expect(contact.country).toHaveValue("Oman");
    await contact.country.selectOption(en.countries[1]);
    await expect(contact.country).toHaveValue(en.countries[1]);
  });

  test("project route requires project type and timeline (blocked on resubmit)", async ({
    page,
  }) => {
    const contact = new ContactPage(page);
    const api = await mockSubmitInquiry(page, reply.payload(inquiry.rateLimited()));
    await contact.goto("?route=project");

    // Timeline is a button group and cannot be "touched" without choosing a
    // value, so the first submit marks every field.
    await contact.submitButton("project").click();
    await expect(contact.error(en.errors.projectType)).toBeVisible();
    await expect(contact.error(en.errors.timeline)).toBeVisible();

    const before = await api.fetchCalls();
    await contact.submitButton("project").click();
    expect(await api.fetchCalls()).toBe(before);
  });

  test("careers route requires name, email, phone and CV", async ({ page }) => {
    const contact = new ContactPage(page);
    const api = await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
    await contact.goto("?route=careers");
    await touch(contact, [en.name, en.email, en.phone, en.roleInterest]);

    await contact.submitButton("careers").click();

    await expect(contact.error(en.errors.name)).toBeVisible();
    await expect(contact.error(en.errors.personalEmail)).toBeVisible();
    await expect(contact.error(en.errors.phone)).toBeVisible();
    await expect(contact.error(en.errors.cv)).toBeVisible();
    await expect(contact.error(en.errors.organisation)).toHaveCount(0);
    await expect(contact.error(en.errors.country)).toHaveCount(0);
    await expect(contact.error(en.errors.message)).toHaveCount(0);
    expect(await api.fetchCalls()).toBe(0);
  });

  test("validates on blur and clears once the value is valid", async ({ page }) => {
    const contact = new ContactPage(page);
    await contact.goto();

    await contact.email.fill("not-an-email");
    await contact.email.blur();
    await expect(contact.error(en.errors.email)).toBeVisible();
    await expect(contact.email).toHaveClass(/border-red-400/);

    await contact.email.fill("jane@example.com");
    await expect(contact.error(en.errors.email)).toHaveCount(0);

    await contact.name.fill("J");
    await contact.name.blur();
    await expect(contact.error(en.errors.name)).toBeVisible();

    const message = contact.field(en.fix);
    await message.fill("Too short");
    await message.blur();
    await expect(contact.error(en.errors.message)).toBeVisible();
  });
});

test.describe("contact form — service inquiry submission", () => {
  test("submits the default country, or the one the user selected", async ({ page }) => {
    const contact = new ContactPage(page);
    const api = await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
    await contact.goto();

    await contact.fillDetails({ ...applicant });
    await contact.field(en.service).selectOption(service);
    await contact.field(en.fix).fill(serviceMessage);
    await contact.submitButton("service").click();
    await expect(contact.successHeading("service")).toBeVisible();
    expect(api.lastInput()).toMatchObject({ country: "Oman" });

    await contact.goto();
    await fillServiceInquiry(contact);
    await contact.country.selectOption(en.countries[1]);
    await contact.submitButton("service").click();
    await expect(contact.successHeading("service")).toBeVisible();
    expect(api.lastInput()).toMatchObject({ country: en.countries[1] });
  });

  test("sends the documented GraphQL payload and shows the confirmation", async ({ page }) => {
    const contact = new ContactPage(page);
    const api = await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
    await contact.goto();
    await fillServiceInquiry(contact);

    api.hold();
    await contact.submitButton("service").click();
    const pending = contact.form.getByRole("button", { name: en.submitting });
    await expect(pending).toBeDisabled();
    api.release();

    await expect(contact.successHeading("service")).toBeVisible();
    await expect(page.locator("#enquiry")).toContainText(applicant.email);

    expect(api.requests).toHaveLength(1);
    expect(api.requests[0].query).toContain("submitInquiry(input: $input)");
    expect(api.lastInput()).toEqual({
      action: "service_inquiry",
      name: applicant.name,
      organisation: applicant.organisation,
      workEmail: applicant.email,
      country,
      service,
      message: serviceMessage,
      website: "",
      turnstileToken: "",
    });
  });

  test("treats a honeypot catch (success, entryId 0) as success", async ({ page }) => {
    const contact = new ContactPage(page);
    await mockSubmitInquiry(page, reply.payload(inquiry.stored({ entryId: 0 })));
    await contact.goto();
    await fillServiceInquiry(contact);
    await contact.submitButton("service").click();
    await expect(contact.successHeading("service")).toBeVisible();
  });

  test("'send another' resets the form", async ({ page }) => {
    const contact = new ContactPage(page);
    await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
    await contact.goto();
    await fillServiceInquiry(contact);
    await contact.submitButton("service").click();
    await expect(contact.successHeading("service")).toBeVisible();

    await page.getByRole("button", { name: messages.en.ContactPage.success.again }).click();

    await expect(contact.name).toHaveValue("");
    await expect(contact.email).toHaveValue("");
    await expect(contact.error(en.errors.name)).toHaveCount(0);
  });
});

test.describe("contact form — server responses", () => {
  test("maps server field errors to translated copy, never the server message", async ({
    page,
  }) => {
    const contact = new ContactPage(page);
    const serverMessage = "Enter a valid email address.";
    await mockSubmitInquiry(
      page,
      reply.payload(
        inquiry.fieldErrors([
          { field: "workEmail", message: serverMessage },
          { field: "country", message: "This field is required." },
        ]),
      ),
    );
    await contact.goto();
    await fillServiceInquiry(contact);
    await contact.submitButton("service").click();

    await expect(contact.error(en.errors.email)).toBeVisible();
    await expect(contact.error(en.errors.country)).toBeVisible();
    await expect(page.getByText(serverMessage)).toHaveCount(0);
    await expect(contact.successHeading("service")).toHaveCount(0);
    await expect(contact.submitButton("service")).toBeEnabled();
  });

  test("[D-4] the user can resubmit after correcting server field errors", async ({ page }) => {
    const contact = new ContactPage(page);
    const api = await mockSubmitInquiry(
      page,
      reply.payload(inquiry.fieldErrors([{ field: "workEmail", message: "Invalid" }])),
      reply.payload(inquiry.stored()),
    );
    await contact.goto();
    await fillServiceInquiry(contact);
    await contact.submitButton("service").click();
    await expect(contact.error(en.errors.email)).toBeVisible();

    await contact.email.fill("jane.smith@example.com");
    await expect(contact.error(en.errors.email)).toHaveCount(0);
    await contact.submitButton("service").click();
    await expect(contact.successHeading("service")).toBeVisible();
    expect(api.requests).toHaveLength(2);
  });

  const generalFailures = [
    ["rate limit (success:false, no field errors)", reply.payload(inquiry.rateLimited())],
    ["HTTP 500", reply.http(500)],
    ["GraphQL errors", reply.graphqlErrors("Internal server error")],
    ["network failure", reply.networkError()],
  ] as const;

  for (const [label, failure] of generalFailures) {
    test(`shows the general error on ${label} and keeps the form`, async ({ page }) => {
      const contact = new ContactPage(page);
      await mockSubmitInquiry(page, failure);
      await contact.goto();
      await fillServiceInquiry(contact);
      await contact.submitButton("service").click();

      await expect(contact.generalError).toBeVisible();
      await expect(contact.successHeading("service")).toHaveCount(0);
      await expect(contact.submitButton("service")).toBeEnabled();
      await expect(contact.name).toHaveValue(applicant.name);
    });
  }

  test("clears the general error when a retry succeeds", async ({ page }) => {
    const contact = new ContactPage(page);
    await mockSubmitInquiry(page, reply.http(503), reply.payload(inquiry.stored()));
    await contact.goto();
    await fillServiceInquiry(contact);
    await contact.submitButton("service").click();
    await expect(contact.generalError).toBeVisible();

    await contact.submitButton("service").click();
    await expect(contact.successHeading("service")).toBeVisible();
  });
});

test.describe("contact form — shared options", () => {
  for (const locale of ["en", "ar"] as const) {
    test(`/${locale}: Managed Branch is offered and sends the accepted service value, with the phone`, async ({ page }) => {
      const copy = messages[locale].ContactPage.form;
      const contact = new ContactPage(page, locale);
      const api = await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
      await contact.goto();
      await contact.fillDetails({ ...applicant, country: copy.countries[0] });
      await contact.field(copy.phoneOptional).fill("24162626");
      await contact.field(copy.service).selectOption({ label: messages[locale].SolutionsPage.managedBranch.title });
      await contact.field(copy.fix).fill(serviceMessage);
      await contact.submitButton("service").click();
      await expect(contact.successHeading("service")).toBeVisible();
      expect(api.lastInput()).toMatchObject({ service: "Managed Branch & Retail Services", phone: "24162626" });
    });
  }
});

test.describe("contact form — project inquiry", () => {
  test("sends a project_inquiry with the shared fields", async ({ page }) => {
    const contact = new ContactPage(page);
    const api = await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
    await contact.goto();
    await fillProjectInquiry(contact);
    await contact.submitButton("project").click();

    await expect(contact.successHeading("project")).toBeVisible();
    expect(api.lastInput()).toMatchObject({
      action: "project_inquiry",
      name: applicant.name,
      organisation: applicant.organisation,
      workEmail: applicant.email,
      country,
      message: "A customer portal integrated with our CRM.",
      website: "",
      turnstileToken: "",
    });
  });

  test("[D-1] sends fixed API keys for projectType and startTimeline", async ({ page }) => {
    const contact = new ContactPage(page);
    const api = await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
    await contact.goto();
    await fillProjectInquiry(contact);
    await contact.submitButton("project").click();
    await expect(contact.successHeading("project")).toBeVisible();
    expect(api.lastInput()).toMatchObject({
      projectType: en.projectTypeKeys[0],
      startTimeline: en.timelineKeys[0],
    });
  });
});

test.describe("contact form — vendor route", () => {
  test("submits vendor_registration and shows success only after the backend confirms", async ({
    page,
  }) => {
    const contact = new ContactPage(page);
    const api = await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
    await contact.goto("?route=vendor");
    await expect(contact.submitButton("vendor")).toBeEnabled();
    await contact.fillDetails({ ...applicant, country });
    await contact.field(en.vendorCategory).selectOption(en.vendorCategoryOptions[0]);
    await contact.field(en.messageOptional).fill("Company profile and capability statement attached on request.");

    await contact.submitButton("vendor").click();

    await expect(contact.successHeading("vendor")).toBeVisible();
    expect(api.lastInput()).toMatchObject({
      action: "vendor_registration",
      service: en.vendorCategoryOptions[0],
    });
  });

  for (const locale of ["en", "ar"] as const) {
    test(`/${locale}: a company profile goes to REST /vendor as multipart, not to GraphQL`, async ({ page }) => {
      const copy = messages[locale].ContactPage.form;
      const contact = new ContactPage(page, locale);
      const graphql = await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
      const api = await mockVendor(
        page,
        reply.payload(inquiry.fieldErrors([{ field: "companyProfile", message: "File rejected." }])),
        reply.payload(inquiry.stored()),
      );
      await contact.goto("?route=vendor");
      await contact.fillDetails({ ...applicant, country: copy.countries[0] });
      await contact.field(copy.phoneOptional).fill("+968 9000 0000");
      await contact.field(copy.vendorCategory).selectOption(copy.vendorCategoryOptions[0]);
      const upload = contact.field(copy.companyProfile);
      await upload.setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: Buffer.from("x") });
      await expect(contact.error(copy.errors.companyProfileType)).toBeVisible();
      // Over the 4 MB hosting limit: explained here, never sent.
      await upload.setInputFiles({ name: "big.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(4 * 1024 * 1024 + 1) });
      await contact.submitButton("vendor").click();
      await expect(contact.error(copy.errors.companyProfileSize)).toBeVisible();
      expect(api.requests).toHaveLength(0);
      await upload.setInputFiles({ name: "profile.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
      await expect(contact.error(copy.errors.companyProfileSize)).toHaveCount(0);

      // Server rejection: our copy, never the server's; then a retry succeeds.
      await contact.submitButton("vendor").click();
      await expect(contact.error(copy.errors.companyProfile)).toBeVisible();
      await expect(page.getByText("File rejected.")).toHaveCount(0);
      await contact.submitButton("vendor").click();
      await expect(contact.successHeading("vendor")).toBeVisible();

      expect(await graphql.fetchCalls()).toBe(0);
      expect(api.requests).toHaveLength(2);
      expect(api.last()?.contentType).toMatch(/^multipart\/form-data; boundary=/);
      expect(api.last()?.files).toEqual({ companyProfile: "profile.pdf" });
      expect(api.last()?.fields).toMatchObject({ workEmail: applicant.email, phone: "+968 9000 0000", message: "", website: "" });
    });
  }

  for (const locale of ["en", "ar"] as const) {
    test(`/${locale}: a long file name is cut short and never widens the form on a phone`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const contact = new ContactPage(page, locale);
      await contact.goto("?route=vendor");
      const width = () => contact.form.evaluate((el) => el.getBoundingClientRect().width);
      const before = await width();
      await contact.field(contact.copy.form.companyProfile).setInputFiles({
        name: `${"long-company-profile-name-".repeat(5)}.pdf`,
        mimeType: "application/pdf",
        buffer: Buffer.from("x"),
      });
      const remove = contact.form.getByRole("button", { name: contact.copy.form.removeFile });
      await remove.scrollIntoViewIfNeeded();
      await expect(remove).toBeInViewport({ ratio: 0.95 });
      expect(await width()).toBe(before);
      expect(before).toBeLessThan(390);
    });
  }

  test("a rejected submission keeps the form and its data and shows no confirmation", async ({
    page,
  }) => {
    const contact = new ContactPage(page);
    await mockSubmitInquiry(page, reply.payload(inquiry.rateLimited()));
    await contact.goto("?route=vendor");
    await contact.fillDetails({ ...applicant, country });
    await contact.field(en.vendorCategory).selectOption(en.vendorCategoryOptions[0]);
    await contact.field(en.messageOptional).fill("Company profile and capability statement attached on request.");

    await contact.submitButton("vendor").click();

    await expect(contact.field(en.name)).toHaveValue(applicant.name);
    await expect(
      page.getByText(messages.en.ContactPage.success.title.vendor),
    ).toHaveCount(0);
  });
});

test.describe("contact form — spam protection", () => {
  test("ships an off-screen, unfocusable honeypot named 'website'", async ({ page }) => {
    const contact = new ContactPage(page);
    await contact.goto();
    await expect(contact.honeypot).toHaveCount(1);
    await expect(contact.honeypot).toHaveAttribute("tabindex", "-1");
    await expect(contact.honeypot).toHaveAttribute("autocomplete", "off");
    const box = await contact.honeypot.boundingBox();
    expect(box && box.x + box.width).toBeLessThan(0);
  });

  test("[D-5] forwards a bot-filled honeypot value so the API can discard it", async ({ page }) => {
    const contact = new ContactPage(page);
    const api = await mockSubmitInquiry(page, reply.payload(inquiry.stored({ entryId: 0 })));
    await contact.goto();
    await fillServiceInquiry(contact);
    await contact.honeypot.fill("https://spam.example", { force: true });
    await contact.submitButton("service").click();
    await expect(contact.successHeading("service")).toBeVisible();
    expect(api.lastInput()?.website).toBe("https://spam.example");
  });

  test("Turnstile is inert without a site key: no widget, no script, empty token", async ({
    page,
    blockedRequests,
  }) => {
    const contact = new ContactPage(page);
    const api = await mockSubmitInquiry(page, reply.payload(inquiry.stored()));
    await contact.goto();
    await expect(page.locator("[data-turnstile-placeholder]")).toHaveCount(0);

    await fillServiceInquiry(contact);
    await contact.submitButton("service").click();
    await expect(contact.successHeading("service")).toBeVisible();

    expect(api.lastInput()?.turnstileToken).toBe("");
    expect(blockedRequests.filter((u) => u.includes("challenges.cloudflare.com"))).toEqual([]);
  });
});

test.describe("contact form — Arabic", () => {
  test("shows Arabic validation copy and Arabic copy for server field errors", async ({ page }) => {
    const ar = messages.ar.ContactPage.form;
    const contact = new ContactPage(page, "ar");
    const serverMessage = "Enter a valid email address.";
    await mockSubmitInquiry(
      page,
      reply.payload(inquiry.fieldErrors([{ field: "workEmail", message: serverMessage }])),
    );
    await contact.goto();

    await contact.submitButton("service").click();
    await expect(contact.error(ar.errors.name)).toBeVisible();

    await contact.fillDetails({ ...applicant, country: ar.countries[0] });
    await contact.field(ar.service).selectOption(messages.ar.Solutions.items[0].title);
    await contact.field(ar.fix).fill(serviceMessage);
    await contact.submitButton("service").click();

    await expect(contact.error(ar.errors.email)).toBeVisible();
    await expect(page.getByText(serverMessage)).toHaveCount(0);
    await expect(contact.email).toHaveAttribute("dir", "ltr");
  });
});
