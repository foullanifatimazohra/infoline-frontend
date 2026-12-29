// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Documents from "@/components/sections/about/documents";
import type { AboutDocumentsData } from "@/lib/about-documents";
import ar from "@/locales/ar.json";
import en from "@/locales/en.json";

/**
 * About › Company documents (Figma 406:3687). Rows come from the CMS company
 * profile (`lib/about-documents.ts`). A row without a usable file shows the
 * DOWNLOAD action disabled, never a link; a row with a file is a download link.
 * Fixtures live only in this test; nothing is written to the CMS.
 */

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

const row = (key: "en" | "ar", over: Partial<AboutDocumentsData["rows"][number]> = {}) => ({
  key,
  label: null,
  meta: null,
  href: null,
  ...over,
});
const data = (over: Partial<AboutDocumentsData> = {}): AboutDocumentsData => ({
  heading: null,
  intro: null,
  rows: [row("en"), row("ar")],
  ...over,
});

const renderDocuments = (locale: "en" | "ar", d: AboutDocumentsData) =>
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : ar}>
      <Documents data={d} />
    </NextIntlClientProvider>,
  );

describe("About › Documents", () => {
  it.each(["en", "ar"] as const)("shows nothing while neither language has a file (%s)", (locale) => {
    const { container } = renderDocuments(locale, data());
    expect(container.innerHTML).toBe("");
  });

  it("turns a card into a download link with the CMS label and file metadata", () => {
    const { container } = renderDocuments(
      "en",
      data({
        heading: "CMS heading",
        intro: "CMS intro",
        rows: [
          row("en", { label: "CMS English profile", meta: "PDF · 248 KB", href: "https://cms.example.test/en.pdf" }),
          row("ar"),
        ],
      }),
    );

    const links = container.querySelectorAll("a");
    expect(links).toHaveLength(1);
    const link = links[0];
    // A plain anchor: the i18n Link would prefix the locale onto a file path.
    expect(link.getAttribute("href")).toBe("https://cms.example.test/en.pdf");
    expect(link.hasAttribute("download")).toBe(true);
    expect(link.className).toContain("focus-visible:outline-brandblue-500");
    expect(link.textContent).toContain("CMS English profile");
    expect(link.textContent).toContain("PDF · 248 KB");
    const action = [...link.querySelectorAll("span")].find(
      (s) => s.textContent === en.AboutPage.documents.items[0].cta,
    )!;
    expect(action.className).toContain("text-brandblue-600");
    expect(action.className).toContain("uppercase");

    expect(container.querySelectorAll("button:disabled")).toHaveLength(1);
    expect(container.textContent).toContain("CMS heading");
    expect(container.textContent).toContain("CMS intro");
  });

  it("keeps the Arabic locale copy when the CMS has no Arabic heading or intro", () => {
    const { container } = renderDocuments("ar", data({ rows: [row("en"), row("ar", { href: "https://cms.example.test/ar.pdf" })] }));
    expect(container.textContent).toContain(ar.AboutPage.documents.title);
    expect(container.textContent).toContain(ar.AboutPage.documents.description);
  });
});
