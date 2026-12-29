// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import Form from "@/components/sections/contact/form";
import { RouteProvider } from "@/components/sections/contact/route-context";

const submitInquiry = vi.fn();
const submitApplication = vi.fn();
const submitVendorRegistration = vi.fn();

vi.mock("@/lib/forms", () => ({
  submitInquiry: (...args: unknown[]) => submitInquiry(...args),
  submitApplication: (...args: unknown[]) => submitApplication(...args),
  submitVendorRegistration: (...args: unknown[]) => submitVendorRegistration(...args),
  // Mirrors the real classifier closely enough for the UI contract.
  classifyInquiryResult: (r: { success: boolean; validationErrors: unknown[] }) =>
    r.success && r.validationErrors.length === 0
      ? "success"
      : !r.success && r.validationErrors.length > 0
        ? "field_errors"
        : "general_error",
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@/components/ui/motion", () => {
  const Box = ({ children, className }: { children?: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  );
  return { Reveal: Box, Stagger: Box, StaggerItem: Box };
});

const locales = { en, ar } as const;
const CONTACT = { email: "connect@infoline.om", phone: "+968 2416 2626" };
const ok = { success: true, message: "", entryId: 7, emailSent: true, validationErrors: [] };

function renderVendor(locale: "en" | "ar") {
  return render(
    <NextIntlClientProvider locale={locale} messages={locales[locale]}>
      <RouteProvider initialRoute="vendor">
        <Form services={[]} contact={CONTACT} />
      </RouteProvider>
    </NextIntlClientProvider>,
  );
}

const submit = () => document.querySelector<HTMLButtonElement>('form button[type="submit"]')!;

function fill(locale: "en" | "ar", opts: { message?: string; category?: boolean } = {}) {
  const f = locales[locale].ContactPage.form;
  const set = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  set(f.name, "Test User");
  set(f.organisation, "Test Org");
  set(f.workEmail, "test@example.com");
  if (opts.category !== false) set(f.vendorCategory, f.vendorCategoryOptions[1]);
  set(f.messageOptional, opts.message ?? "Our company profile and capability.");
}

beforeEach(() => {
  for (const fn of [submitInquiry, submitApplication, submitVendorRegistration]) fn.mockReset();
  vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", "http://127.0.0.1:3199/graphql");
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe.each(["en", "ar"] as const)("vendor registration (%s)", (locale) => {
  const f = locales[locale].ContactPage.form;
  const success = locales[locale].ContactPage.success.title.vendor;

  it("is enabled and sends action vendor_registration with the mapped fields", async () => {
    submitInquiry.mockResolvedValue(ok);
    renderVendor(locale);
    expect(submit().disabled).toBe(false);
    fill(locale);
    fireEvent.submit(submit().closest("form")!);

    await screen.findByText(success);
    expect(submitInquiry).toHaveBeenCalledTimes(1);
    expect(submitInquiry.mock.calls[0][0]).toMatchObject({
      action: "vendor_registration",
      name: "Test User",
      organisation: "Test Org",
      workEmail: "test@example.com",
      country: f.countries[0],
      service: f.vendorCategoryOptions[1],
      message: "Our company profile and capability.",
      website: "",
    });
  });

  it("blocks invalid submissions: required fields and email format; the message is optional", () => {
    renderVendor(locale);
    fireEvent.submit(submit().closest("form")!);
    expect(submitInquiry).not.toHaveBeenCalled();
    expect(screen.getByText(f.errors.name)).toBeTruthy();
    expect(screen.getByText(f.errors.organisation)).toBeTruthy();
    expect(screen.getByText(f.errors.email)).toBeTruthy();
    expect(screen.queryByText(f.errors.message)).toBeNull();

    fill(locale);
    fireEvent.change(screen.getByLabelText(f.workEmail), { target: { value: "not-an-email" } });
    fireEvent.submit(submit().closest("form")!);
    expect(submitInquiry).not.toHaveBeenCalled();
    expect(screen.getByText(f.errors.email)).toBeTruthy();
  });

  it("sends without a message or phone, and adds the phone when one is given", async () => {
    submitInquiry.mockResolvedValue(ok);
    renderVendor(locale);
    fill(locale, { message: "" });
    fireEvent.change(screen.getByLabelText(f.phoneOptional), { target: { value: "call me" } });
    fireEvent.submit(submit().closest("form")!);
    expect(screen.getByText(f.errors.phone)).toBeTruthy();
    expect(submitInquiry).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(f.phoneOptional), { target: { value: "+968 9000 0000" } });
    fireEvent.submit(submit().closest("form")!);
    await screen.findByText(success);
    expect(submitInquiry.mock.calls[0][0]).toMatchObject({ message: "", phone: "+968 9000 0000" });
  });

  it("sends the company profile to the vendor endpoint instead of GraphQL", async () => {
    submitVendorRegistration.mockResolvedValue(ok);
    renderVendor(locale);
    fill(locale);
    const file = new File(["x"], "Profile.PPTX");
    fireEvent.change(screen.getByLabelText(f.companyProfile), { target: { files: [file] } });
    expect(screen.getByText("Profile.PPTX")).toBeTruthy();
    fireEvent.submit(submit().closest("form")!);

    await screen.findByText(success);
    expect(submitInquiry).not.toHaveBeenCalled();
    const body = Object.fromEntries(submitVendorRegistration.mock.calls[0][0] as FormData);
    expect(body).toEqual({
      name: "Test User",
      organisation: "Test Org",
      workEmail: "test@example.com",
      country: f.countries[0],
      service: f.vendorCategoryOptions[1],
      message: "Our company profile and capability.",
      companyProfile: file,
      website: "",
      turnstileToken: "",
    });
  });

  it("explains a wrong or oversized profile at once, blocks it, and lets the visitor remove it", async () => {
    submitInquiry.mockResolvedValue(ok);
    renderVendor(locale);
    fill(locale);
    const input = screen.getByLabelText(f.companyProfile);
    fireEvent.change(input, { target: { files: [new File(["x"], "logo.png")] } });
    expect(screen.getByText(f.errors.companyProfileType)).toBeTruthy();

    const big = new File(["x"], "big.pdf");
    Object.defineProperty(big, "size", { value: 10 * 1024 * 1024 + 1 });
    fireEvent.change(input, { target: { files: [big] } });
    expect(await screen.findByText(f.errors.companyProfileSize)).toBeTruthy();
    fireEvent.submit(submit().closest("form")!);
    expect(submitVendorRegistration).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: f.removeFile }));
    fireEvent.submit(submit().closest("form")!);
    await screen.findByText(success);
    expect(submitInquiry).toHaveBeenCalledTimes(1);
  });

  it("shows no success when the backend reports a business failure, and keeps the input", async () => {
    submitInquiry.mockResolvedValue({
      ...ok,
      success: false,
      entryId: 0,
      message: "Too many submissions",
    });
    renderVendor(locale);
    fill(locale);
    fireEvent.submit(submit().closest("form")!);

    await screen.findByText(f.submitError);
    expect(screen.queryByText(success)).toBeNull();
    expect(screen.getByLabelText(f.name)).toHaveProperty("value", "Test User");
    expect(screen.getByLabelText(f.messageOptional)).toHaveProperty(
      "value",
      "Our company profile and capability.",
    );
    // Server English text is never rendered.
    expect(screen.queryByText("Too many submissions")).toBeNull();
  });

  it("maps server field errors to translated copy without showing success", async () => {
    submitInquiry.mockResolvedValue({
      ...ok,
      success: false,
      entryId: 0,
      validationErrors: [{ field: "workEmail", message: "Invalid email" }],
    });
    renderVendor(locale);
    fill(locale);
    fireEvent.submit(submit().closest("form")!);

    await screen.findByText(f.errors.email);
    expect(screen.queryByText(success)).toBeNull();
    expect(screen.queryByText("Invalid email")).toBeNull();
  });

  it("shows a general error on network/GraphQL failure and keeps the input", async () => {
    submitInquiry.mockRejectedValue(new Error("network down"));
    renderVendor(locale);
    fill(locale);
    fireEvent.submit(submit().closest("form")!);

    await screen.findByText(f.submitError);
    expect(screen.queryByText(success)).toBeNull();
    expect(screen.getByLabelText(f.organisation)).toHaveProperty("value", "Test Org");
    // Re-submission is possible after a failure.
    await waitFor(() => expect(submit().disabled).toBe(false));
  });

  it("prevents duplicate submissions while a request is pending", async () => {
    let resolve!: (v: typeof ok) => void;
    submitInquiry.mockReturnValue(new Promise((r) => (resolve = r)));
    renderVendor(locale);
    fill(locale);
    const form = submit().closest("form")!;
    fireEvent.submit(form);
    fireEvent.submit(form);

    await waitFor(() => expect(submit().disabled).toBe(true));
    expect(submitInquiry).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(success)).toBeNull();

    resolve(ok);
    await screen.findByText(success);
    expect(submitInquiry).toHaveBeenCalledTimes(1);
  });
});

describe("vendor registration without a CMS endpoint", () => {
  it("stays disabled and never calls the API", () => {
    vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", "");
    renderVendor("en");
    expect(submit().disabled).toBe(true);
    fireEvent.submit(submit().closest("form")!);
    expect(submitInquiry).not.toHaveBeenCalled();
  });
});

describe.each(["en", "ar"] as const)("careers route on the contact form (%s)", (locale) => {
  const f = locales[locale].ContactPage.form;
  const success = locales[locale].ContactPage.success.title.careers;
  const cv = new File(["%PDF"], "cv.pdf");
  const set = (l: string, v: string) => fireEvent.change(screen.getByLabelText(l), { target: { value: v } });
  const attach = (file: File) => fireEvent.change(screen.getByLabelText(f.cv), { target: { files: [file] } });
  const send = () => fireEvent.submit(submit().closest("form")!);
  const open = () =>
    render(
      <NextIntlClientProvider locale={locale} messages={locales[locale]}>
        <RouteProvider initialRoute="careers">
          <Form services={[]} contact={CONTACT} />
        </RouteProvider>
      </NextIntlClientProvider>,
    );

  it("asks for Email (not Work email) and has no Organisation or Country", () => {
    open();
    expect(screen.getByLabelText(f.email)).toBeTruthy();
    for (const label of [f.workEmail, f.organisation, f.country]) expect(screen.queryByLabelText(label)).toBeNull();
  });

  it("requires name, email, phone and CV only", () => {
    open();
    send();
    for (const key of ["name", "personalEmail", "phone", "cv"] as const) expect(screen.getByText(f.errors[key])).toBeTruthy();
    expect(screen.getAllByRole("alert")).toHaveLength(4);
    expect(submitApplication).not.toHaveBeenCalled();
  });

  it("posts the application to /apply, never to the inquiry API; an empty role stays empty", async () => {
    submitApplication.mockResolvedValue(ok);
    open();
    set(f.name, "Test User");
    set(f.email, "test@example.com");
    set(f.phone, "+968 9000 0000");
    attach(cv);
    send();
    await screen.findByText(success);
    expect(submitInquiry).not.toHaveBeenCalled();
    expect(Object.fromEntries(submitApplication.mock.calls[0][0] as FormData)).toEqual({
      name: "Test User",
      email: "test@example.com",
      phone: "+968 9000 0000",
      position: "",
      message: "",
      cv,
      website: "",
      turnstileToken: "",
    });
  });

  it("rejects a wrong or oversized CV", () => {
    open();
    attach(new File(["x"], "cv.pptx"));
    expect(screen.getByText(f.errors.cvType)).toBeTruthy();
    const big = new File(["x"], "cv.docx");
    Object.defineProperty(big, "size", { value: 5 * 1024 * 1024 + 1 });
    attach(big);
    expect(screen.getByText(f.errors.cvSize)).toBeTruthy();
  });

  it("needs a Turnstile token when a site key is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "test-key");
    open();
    set(f.name, "Test User");
    set(f.email, "test@example.com");
    set(f.phone, "+968 9000 0000");
    attach(cv);
    send();
    expect(screen.getByText(f.turnstileRequired)).toBeTruthy();
    expect(submitApplication).not.toHaveBeenCalled();
  });
});
