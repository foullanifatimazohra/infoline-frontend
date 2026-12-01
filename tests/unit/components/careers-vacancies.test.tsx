// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Vacancies from "@/components/sections/careers/vacancies";
import type { VacanciesResult } from "@/lib/careers-vacancies";
import ar from "@/locales/ar.json";
import en from "@/locales/en.json";

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(cleanup);

const renderVacancies = (result: VacanciesResult, locale: "en" | "ar" = "en") =>
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : ar}>
      <Vacancies result={result} />
    </NextIntlClientProvider>,
  );

const roles = [
  { id: 1, title: "CMS Role One", discipline: "Ops", location: "Sohar", jobType: "Full Time", portalUrl: "https://careers.example.org/apply", portalLabel: "Apply now" },
  { id: 2, title: "CMS Role Two", discipline: null, location: null, jobType: null, portalUrl: null, portalLabel: null },
];

describe("Careers › Vacancies", () => {
  it("renders one card per CMS role, with CMS text and a localized Full-time label", () => {
    const { container } = renderVacancies({ status: "cms", roles });
    const rows = container.querySelectorAll("ul > li");
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain("CMS Role One");
    expect(rows[0].textContent).toContain("Sohar");
    expect(rows[0].textContent).toContain(en.CareersPage.vacancies.fullTime);
  });

  it("uses the Arabic Full-time label for the same CMS value", () => {
    const { container } = renderVacancies({ status: "cms", roles }, "ar");
    expect(container.querySelector("ul > li")!.textContent).toContain(ar.CareersPage.vacancies.fullTime);
  });

  it("omits missing optional fields: no labels, no undefined/null text", () => {
    const { container } = renderVacancies({ status: "cms", roles }, "ar");
    const second = container.querySelectorAll("ul > li")[1];
    expect(second.textContent).toContain("CMS Role Two");
    expect(second.textContent).not.toContain(ar.CareersPage.vacancies.columns.discipline + " ·");
    expect(second.textContent).not.toContain(ar.CareersPage.vacancies.columns.location + " ·");
    expect(second.textContent).not.toMatch(/undefined|null/);
    expect(second.textContent).not.toContain(ar.CareersPage.vacancies.fullTime);
  });

  it("Apply is an external link to the CMS portal URL; no URL means a disabled control; never a form", () => {
    const { container } = renderVacancies({ status: "cms", roles });
    const links = container.querySelectorAll("li a");
    expect(links).toHaveLength(1);
    const a = links[0] as HTMLAnchorElement;
    expect(a.getAttribute("href")).toBe("https://careers.example.org/apply");
    expect(a.getAttribute("target")).toBe("_blank");
    expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    expect(a.textContent).toBe("Apply now"); // CMS label (English)
    const buttons = container.querySelectorAll("li button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveProperty("disabled", true);
    expect(container.querySelectorAll("form")).toHaveLength(0);
  });

  it("Arabic keeps the localized Apply label for the same CMS portal link", () => {
    const { container } = renderVacancies({ status: "cms", roles }, "ar");
    const a = container.querySelector("li a")!;
    expect(a.getAttribute("href")).toBe("https://careers.example.org/apply");
    expect(a.textContent).toBe(ar.CareersPage.vacancies.columns.apply);
  });

  it.each([
    ["empty", "empty"],
    ["error", "unavailable"],
  ] as const)("%s CMS result shows the localized message and no table", (status, key) => {
    const result: VacanciesResult = status === "empty" ? { status } : { status, failure: { kind: "network" } };
    const { container } = renderVacancies(result);
    expect(screen.getByRole("status").textContent).toBe(en.CareersPage.vacancies[key]);
    expect(container.querySelectorAll("ul, button")).toHaveLength(0);
  });

  it("never reads static vacancy data from the locale files", () => {
    const src = readFileSync("components/sections/careers/vacancies.tsx", "utf8");
    expect(src).not.toMatch(/vacancies\.roles|t\.raw\(|messages\//);
    // Even with the static roles present in the locale, only CMS roles render.
    const { container } = renderVacancies({ status: "cms", roles: [roles[0]] });
    expect(container.textContent).not.toContain(en.CareersPage.vacancies.roles[0].title);
  });
});
