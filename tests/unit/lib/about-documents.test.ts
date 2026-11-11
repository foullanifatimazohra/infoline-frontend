import { describe, expect, it, vi } from "vitest";
import {
  formatFileSize,
  getAboutDocuments,
  resolveDocumentHref,
  toAboutDocuments,
} from "@/lib/about-documents";
import type { CompanyProfile } from "@/lib/wp/types";

const file = (url: string, over: Partial<{ fileSize: number | null; mimeType: string | null }> = {}) => ({
  url,
  fileSize: 1048576,
  mimeType: "application/pdf",
  ...over,
});
const profile = (over: Partial<CompanyProfile> = {}): CompanyProfile => ({
  heading: "Profile",
  intro: "Intro",
  headingAr: "ملف",
  introAr: "مقدمة",
  en: { label: "English", file: file("https://cms.example.test/en.pdf") },
  ar: { label: null, file: file("https://cms.example.test/ar.pdf", { fileSize: 2048 }) },
  ...over,
});

describe("resolveDocumentHref", () => {
  it.each([
    [file("https://cms.example.test/a.pdf"), "https://cms.example.test/a.pdf"],
    [file("https://cms.example.test/download?id=1"), "https://cms.example.test/download?id=1"], // pdf by mime type
    [file("https://cms.example.test/a.PDF", { mimeType: null }), "https://cms.example.test/a.PDF"], // pdf by extension
  ])("accepts %j", (f, href) => expect(resolveDocumentHref(f)).toBe(href));

  it.each([
    file("javascript:alert(1)"),
    file("data:application/pdf;base64,AAAA"),
    file("//evil.test/a.pdf"),
    file("/relative/a.pdf"),
    file("https://cms.example.test/a.docx", { mimeType: "application/msword" }),
    file(""),
    null,
    undefined,
  ])("rejects %j", (f) => expect(resolveDocumentHref(f as never)).toBeNull());
});

describe("formatFileSize", () => {
  it.each([
    [253676, "248 KB"],
    [1048576, "1.0 MB"],
    [10, "1 KB"],
    [0, null],
    [null, null],
  ])("%j -> %j", (n, out) => expect(formatFileSize(n)).toBe(out));
});

describe("toAboutDocuments", () => {
  it("maps both files, CMS labels and file metadata", () => {
    const d = toAboutDocuments(profile(), "en");
    expect(d.heading).toBe("Profile");
    expect(d.intro).toBe("Intro");
    expect(d.rows).toEqual([
      { key: "en", label: "English", meta: "PDF · 1.0 MB", href: "https://cms.example.test/en.pdf" },
      { key: "ar", label: null, meta: "PDF · 2 KB", href: "https://cms.example.test/ar.pdf" },
    ]);
  });

  it("uses the Arabic heading/intro in Arabic and never the English ones", () => {
    const d = toAboutDocuments(profile({ headingAr: null, introAr: null }), "ar");
    expect(d.heading).toBeNull();
    expect(d.intro).toBeNull();
    expect(toAboutDocuments(profile(), "ar").heading).toBe("ملف");
  });

  it("unusable or missing files leave the row disabled (no href, no meta)", () => {
    const d = toAboutDocuments(
      profile({ en: { label: null, file: file("javascript:x") }, ar: { label: null, file: null } }),
      "en",
    );
    expect(d.rows.map((r) => [r.href, r.meta])).toEqual([
      [null, null],
      [null, null],
    ]);
  });

  it("null profile (CMS empty) gives disabled rows and no overrides", () => {
    expect(toAboutDocuments(null, "en")).toEqual({
      heading: null,
      intro: null,
      rows: [
        { key: "en", label: null, meta: null, href: null },
        { key: "ar", label: null, meta: null, href: null },
      ],
    });
  });
});

describe("getAboutDocuments", () => {
  it("falls back to disabled rows when the CMS request fails, and logs it", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const d = await getAboutDocuments("en", () => Promise.reject(new Error("down")));
    expect(d.rows.every((r) => r.href === null)).toBe(true);
    expect(err).toHaveBeenCalled();
  });
});
