// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import Form from "@/components/sections/contact/form";
import { RouteProvider } from "@/components/sections/contact/route-context";

const submitInquiry = vi.fn();
vi.mock("@/lib/forms", () => ({
  submitInquiry: (...a: unknown[]) => submitInquiry(...a),
  classifyInquiryResult: (r: { success: boolean; validationErrors: unknown[] }) =>
    r.success && r.validationErrors.length === 0
      ? "success"
      : !r.success && r.validationErrors.length > 0
        ? "field_errors"
        : "general_error",
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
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

type Opts = {
  callback: (t: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};
let widget: Opts;
const api = { render: vi.fn(), remove: vi.fn(), reset: vi.fn() };

function setup(locale: "en" | "ar") {
  render(
    <NextIntlClientProvider locale={locale} messages={locales[locale]}>
      <RouteProvider initialRoute="vendor">
        <Form services={[]} contact={CONTACT} />
      </RouteProvider>
    </NextIntlClientProvider>,
  );
}
const submit = () => document.querySelector<HTMLButtonElement>('form button[type="submit"]')!;
function fill(locale: "en" | "ar") {
  const f = locales[locale].ContactPage.form;
  const set = (l: string, v: string) => fireEvent.change(screen.getByLabelText(l), { target: { value: v } });
  set(f.name, "Test User");
  set(f.organisation, "Test Org");
  set(f.workEmail, "test@example.com");
  set(f.vendorCategory, f.vendorCategoryOptions[1]);
  set(f.messageOptional, "Our company profile and capability.");
}
const flush = () => act(async () => {});

beforeEach(() => {
  submitInquiry.mockReset();
  Object.values(api).forEach((m) => m.mockReset());
  api.render.mockImplementation((_el: HTMLElement, o: Opts) => {
    widget = o;
    return "w1";
  });
  window.turnstile = api as unknown as typeof window.turnstile;
  vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", "http://127.0.0.1:3199/graphql");
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "test-key");
});
afterEach(() => {
  cleanup();
  delete window.turnstile;
  vi.unstubAllEnvs();
});

describe.each(["en", "ar"] as const)("form with Turnstile configured (%s)", (locale) => {
  const f = locales[locale].ContactPage.form;

  it("blocks submit without a token and sends nothing", async () => {
    setup(locale);
    await flush();
    fill(locale);
    fireEvent.submit(submit().closest("form")!);
    expect(await screen.findByText(f.turnstileRequired)).toBeTruthy();
    expect(submitInquiry).not.toHaveBeenCalled();
  });

  it("maps a valid token into turnstileToken with an empty honeypot", async () => {
    submitInquiry.mockResolvedValue(ok);
    setup(locale);
    await flush();
    act(() => widget.callback("tok-123"));
    fill(locale);
    fireEvent.submit(submit().closest("form")!);
    await waitFor(() => expect(submitInquiry).toHaveBeenCalledTimes(1));
    expect(submitInquiry.mock.calls[0][0]).toMatchObject({ website: "", turnstileToken: "tok-123" });
  });

  it("treats success with emailSent:false as success, with no error", async () => {
    submitInquiry.mockResolvedValue({ ...ok, emailSent: false });
    setup(locale);
    await flush();
    act(() => widget.callback("t"));
    fill(locale);
    fireEvent.submit(submit().closest("form")!);
    await screen.findByText(locales[locale].ContactPage.success.title.vendor);
    expect(screen.queryByText(f.submitError)).toBeNull();
  });

  it("shows the verification error on token rejection, keeps input and invalidates the token", async () => {
    submitInquiry.mockResolvedValue({
      ...ok,
      success: false,
      entryId: 0,
      validationErrors: [{ field: "turnstileToken", message: "Verification failed" }],
    });
    setup(locale);
    await flush();
    act(() => widget.callback("bad"));
    fill(locale);
    fireEvent.submit(submit().closest("form")!);
    expect(await screen.findByText(f.turnstileRequired)).toBeTruthy();
    expect(screen.queryByText("Verification failed")).toBeNull();
    expect(screen.getByLabelText(f.name)).toHaveProperty("value", "Test User");
    await waitFor(() => expect(api.reset).toHaveBeenCalled());
    // Token was cleared: resubmitting is blocked until a fresh one arrives.
    fireEvent.submit(submit().closest("form")!);
    expect(submitInquiry).toHaveBeenCalledTimes(1);
  });

  it("explains an unavailable widget instead of submitting", async () => {
    setup(locale);
    await flush();
    act(() => widget["error-callback"]());
    fill(locale);
    fireEvent.submit(submit().closest("form")!);
    expect(await screen.findByText(f.turnstileUnavailable)).toBeTruthy();
    expect(submitInquiry).not.toHaveBeenCalled();
  });

  it("blocks after the token expires", async () => {
    setup(locale);
    await flush();
    act(() => widget.callback("t"));
    act(() => widget["expired-callback"]());
    fill(locale);
    fireEvent.submit(submit().closest("form")!);
    expect(await screen.findByText(f.turnstileRequired)).toBeTruthy();
    expect(submitInquiry).not.toHaveBeenCalled();
  });
});
