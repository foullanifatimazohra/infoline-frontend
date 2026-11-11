// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import Hero from "@/components/sections/case-studies/hero";
import Chapters from "@/components/sections/case-studies/chapters";
import Cta from "@/components/sections/case-studies/cta";
import type { CaseStudyChapter } from "@/lib/case-studies";
import en from "@/locales/en.json";
import ar from "@/locales/ar.json";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));
vi.mock("@/components/sections/case-studies/cta-backdrop", () => ({ default: () => null }));
vi.mock("@/components/ui/motion", () => {
  const Box = ({ children, className, as: As = "div" }: { children?: React.ReactNode; className?: string; as?: React.ElementType }) => (
    <As className={className}>{children}</As>
  );
  return {
    Reveal: Box,
    Stagger: Box,
    StaggerItem: Box,
    CountUp: ({ value, className }: { value: string; className?: string }) => <span className={className}>{value}</span>,
    MaskText: ({ segments, as: As = "h2", className }: { segments: { text: string }[]; as?: React.ElementType; className?: string }) => (
      <As className={className}>{segments.map((s) => s.text).join(" ")}</As>
    ),
  };
});

afterEach(cleanup);
const messages = { en, ar } as const;

const wrap = (ui: React.ReactNode, locale: "en" | "ar") =>
  render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {ui}
    </NextIntlClientProvider>,
  ).container;

const chapter = (over: Partial<CaseStudyChapter> = {}): CaseStudyChapter => ({
  number: "01",
  title: "Chapter title",
  serviceLine: "Contact Centre",
  client: "Example Ministry",
  scale: "200 seats",
  challenge: "The challenge.",
  approach: ["Approach line one.", "Approach line two."],
  results: [
    { value: "-32%", text: "Handle time" },
    { value: "6", text: "Channels" },
    { value: "100%", text: "Analysed" },
  ],
  quote: { text: "A quote.", attribution: "A. Example" },
  ...over,
});

describe.each(["en", "ar"] as const)("Case Studies sections (%s)", (locale) => {
  it("Chapters renders every CMS block with 01/02/03 step headings", () => {
    const c = wrap(<Chapters status="cms" chapters={[chapter()]} />, locale);
    const t = messages[locale].CaseStudiesPage.labels;
    expect(c.querySelectorAll("article")).toHaveLength(1);
    const heads = [...c.querySelectorAll("h3")].map((h) => h.textContent);
    expect(heads).toEqual([`01 — ${t.challenge}`, `02 — ${t.approach}`, `03 — ${t.results}`]);
    expect(c.querySelectorAll("article h2")[0].textContent).toBe("Chapter title");
    // Two approach lines -> two paragraphs; three results -> three cards.
    expect(c.textContent).toContain("Approach line two.");
    expect(c.querySelectorAll("article ul > li")).toHaveLength(3);
    expect(c.querySelector("blockquote")!.textContent).toBe("A quote.");
    expect(c.querySelector("figcaption")!.textContent).toBe("A. Example");
    expect(c.querySelector("article")!.id).toBe("case-01");
  });

  it("omits empty optional blocks and renumbers the rest (no undefined, no placeholders)", () => {
    const c = wrap(
      <Chapters
        status="cms"
        chapters={[chapter({ challenge: null, scale: null, client: null, serviceLine: null, quote: null, approach: [] })]}
      />,
      locale,
    );
    const heads = [...c.querySelectorAll("h3")].map((h) => h.textContent);
    expect(heads).toEqual([`01 — ${messages[locale].CaseStudiesPage.labels.results}`]);
    expect(c.querySelector("blockquote")).toBeNull();
    const labels = messages[locale].CaseStudiesPage.labels;
    for (const gone of [labels.client, labels.scale, labels.serviceLine]) expect(c.textContent).not.toContain(gone);
    expect(c.textContent).not.toMatch(/undefined|null|\[/);
  });

  it("uses the 4-column results grid from four results and 3 columns below", () => {
    const four = Array.from({ length: 4 }, (_, i) => ({ value: String(i), text: "x" }));
    const a = wrap(<Chapters status="cms" chapters={[chapter({ results: four })]} />, locale);
    expect(a.querySelector("article ul")!.className).toContain("lg:grid-cols-4");
    cleanup();
    const b = wrap(<Chapters status="cms" chapters={[chapter()]} />, locale);
    expect(b.querySelector("article ul")!.className).toContain("sm:grid-cols-3");
  });

  it("empty and error render distinct, localized notices and no chapters", () => {
    const s = messages[locale].CaseStudiesPage.states;
    const empty = wrap(<Chapters status="empty" chapters={[]} />, locale);
    expect(empty.querySelector("[data-case-studies-state=empty]")!.textContent).toBe(s.empty);
    expect(empty.querySelector("article")).toBeNull();
    cleanup();
    const error = wrap(<Chapters status="error" chapters={[]} />, locale);
    expect(error.querySelector("[data-case-studies-state=error]")!.textContent).toBe(s.unavailable);
    expect(s.empty).not.toBe(s.unavailable);
  });

  it("Hero: headline stays typographic (lead + accent); intro and movement come from props", () => {
    const t = messages[locale].CaseStudiesPage.hero;
    const c = wrap(
      <Hero intro="Hub intro text" movement={[{ value: "+7.0", title: "Voice", subtitle: "Digital" }, { value: "6", title: "Channels", subtitle: null }]} />,
      locale,
    );
    expect(c.querySelector("h1")!.textContent).toBe(`${t.titleLead} ${t.titleAccent}`);
    expect(c.textContent).toContain("Hub intro text");
    expect(c.querySelectorAll("ul > li")).toHaveLength(2);
    expect(c.textContent).toContain(t.movementLabel);
  });

  it("Hero: no intro and no movement removes the paragraph and the whole panel", () => {
    const c = wrap(<Hero intro={null} movement={[]} />, locale);
    expect(c.querySelector("p")).toBeNull();
    expect(c.querySelector("ul")).toBeNull();
    expect(c.textContent).not.toContain(messages[locale].CaseStudiesPage.hero.movementLabel);
    expect(c.querySelector("h1")).not.toBeNull();
  });

  it("Cta: heading, description and link from the hub; each part optional", () => {
    const full = wrap(<Cta cta={{ heading: "Talk", description: "Desc", button: { label: "Go", href: "/contact" } }} />, locale);
    expect(full.querySelector("h3")!.textContent).toBe("Talk");
    expect(full.querySelector("a")!.getAttribute("href")).toBe("/contact");
    cleanup();
    const bare = wrap(<Cta cta={{ heading: "Talk", description: null, button: null }} />, locale);
    expect(bare.querySelector("p")).toBeNull();
    expect(bare.querySelector("a")).toBeNull();
    cleanup();
    expect(wrap(<Cta cta={null} />, locale).querySelector("section")).toBeNull();
  });
});
