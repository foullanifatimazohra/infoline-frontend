// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import Form from "@/components/sections/contact/form";
import { RouteProvider } from "@/components/sections/contact/route-context";

const submitInquiry = vi.fn();

vi.mock("@/lib/forms", () => ({
  submitInquiry: (...args: unknown[]) => submitInquiry(...args),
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
  set(f.message, opts.message ?? "Our company profile and capability.");
}

beforeEach(() => {
  submitInquiry.mockReset();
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

  it("blocks invalid submissions: required fields, email format and message", () => {
    renderVendor(locale);
    fireEvent.submit(submit().closest("form")!);
    expect(submitInquiry).not.toHaveBeenCalled();
    expect(screen.getByText(f.errors.name)).toBeTruthy();
    expect(screen.getByText(f.errors.organisation)).toBeTruthy();
    expect(screen.getByText(f.errors.email)).toBeTruthy();
    expect(screen.getByText(f.errors.message)).toBeTruthy();

    fill(locale);
    fireEvent.change(screen.getByLabelText(f.workEmail), { target: { value: "not-an-email" } });
    fireEvent.submit(submit().closest("form")!);
    expect(submitInquiry).not.toHaveBeenCalled();
    expect(screen.getByText(f.errors.email)).toBeTruthy();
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
    expect(screen.getByLabelText(f.message)).toHaveProperty(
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

describe("careers route on the contact form", () => {
  it("never calls the inquiry API (no project_inquiry fallthrough)", () => {
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <RouteProvider initialRoute="careers">
          <Form services={[]} contact={CONTACT} />
        </RouteProvider>
      </NextIntlClientProvider>,
    );
    const f = en.ContactPage.form;
    const set = (l: string, v: string) =>
      fireEvent.change(screen.getByLabelText(l), { target: { value: v } });
    set(f.name, "Test User");
    set(f.workEmail, "test@example.com");
    set(f.roleInterest, "Agent");
    fireEvent.submit(submit().closest("form")!);
    expect(submitInquiry).not.toHaveBeenCalled();
    expect(screen.getByText(f.unavailable)).toBeTruthy();
  });
});
