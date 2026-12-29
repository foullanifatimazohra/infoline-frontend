// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";
import Form from "@/components/sections/contact/form";
import { RouteProvider, type RouteId } from "@/components/sections/contact/route-context";

const submitInquiry = vi.fn();
const submitApplication = vi.fn();

vi.mock("@/lib/forms", () => ({
  submitInquiry: (...args: unknown[]) => submitInquiry(...args),
  submitApplication: (...args: unknown[]) => submitApplication(...args),
  classifyInquiryResult: (r: { success: boolean }) => (r.success ? "success" : "error"),
  CHOICE: {},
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

function renderForm(locale: "en" | "ar", route: RouteId) {
  return render(
    <NextIntlClientProvider locale={locale} messages={locales[locale]}>
      <RouteProvider initialRoute={route}>
        <Form services={[{ title: "Contact Centre" }]} contact={CONTACT} />
      </RouteProvider>
    </NextIntlClientProvider>,
  );
}

const submitButton = () => document.querySelector<HTMLButtonElement>('form button[type="submit"]')!;

beforeEach(() => {
  submitInquiry.mockReset();
  vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", "https://cms.test/graphql");
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe.each(["en", "ar"] as const)("submission guard on (%s)", (locale) => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS", "true"));

  it.each(["service", "project", "vendor", "careers"] as const)(
    "%s: form stays visible, shows the unavailable copy, disables submit and never calls the API",
    (route) => {
      renderForm(locale, route);
      expect(screen.getByRole("status").textContent).toBe(locales[locale].ContactPage.form.unavailable);
      expect(submitButton().disabled).toBe(true);
      fireEvent.submit(submitButton().closest("form")!);
      expect(submitInquiry).not.toHaveBeenCalled();
      expect(submitApplication).not.toHaveBeenCalled();
    },
  );
});

describe("submission guard off", () => {
  it.each([undefined, "false", "TRUE"])("value %j: no unavailable state, submit enabled", (value) => {
    vi.stubEnv("NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS", value);
    renderForm("en", "service");
    expect(screen.queryByRole("status")).toBeNull();
    expect(submitButton().disabled).toBe(false);
  });
});
