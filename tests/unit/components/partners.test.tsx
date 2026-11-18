// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PartnersView, marqueeCopies, marqueeDuration } from "@/components/sections/home/partners";
import type { PartnerRows } from "@/lib/clients";
import ar from "@/locales/ar.json";
import en from "@/locales/en.json";
import { HOME_SETTINGS_FIXTURE } from "../../support/cms-stub/fixtures.mjs";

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

const copyOf = (locale: "en" | "ar") => {
  const s = locale === "en" ? HOME_SETTINGS_FIXTURE.en.partnersSection : HOME_SETTINGS_FIXTURE.ar.partnersSectionAr;
  return { eyebrow: s.eyebrow, title: s.title, description: s.description };
};

const logos = (n: number, p = "p") =>
  Array.from({ length: n }, (_, i) => ({ id: `${p}${i}`, src: `https://cms.example/${p}${i}.png`, alt: `Partner ${p}${i}` }));
const FIGMA_ROWS: PartnerRows = { rowOne: logos(8, "a"), rowTwo: logos(9, "b") };

const renderPartners = (locale: "en" | "ar", rows: PartnerRows = FIGMA_ROWS, status: "ok" | "empty" | "error" = "ok") =>
  render(
    <NextIntlClientProvider locale={locale} messages={locale === "en" ? en : ar}>
      <PartnersView copy={copyOf(locale)} rows={rows} status={status} />
    </NextIntlClientProvider>,
  );

describe("Home › Partners", () => {
  it.each(["en", "ar"] as const)("uses the Figma heading and body tokens (%s)", (locale) => {
    const { container } = renderPartners(locale);
    const copy = copyOf(locale);
    const heading = container.querySelector("h2")!;
    const description = container.querySelector("section p")!;

    // Figma heading/2xl/bold: Avenir Black, weight 900 (closure report 2026-11-07), 36/44 from sm.
    expect(heading.className).toContain("font-black");
    expect(heading.className).toContain("sm:text-[36px]");
    expect(heading.className).toContain("sm:leading-11");
    expect(heading.className).not.toContain("font-bold");
    expect(heading.textContent).toBe(copy.title);

    // Figma content/base/inverse-tertiary: #90A4AE (--color-slate-300).
    expect(description.className).toContain("text-slate-300");
    expect(description.className).not.toContain("text-slate-400");
    expect(description.textContent).toBe(copy.description);
  });

  it("keeps two opposing, seamless rows of the CMS partner logos", () => {
    const { container } = renderPartners("en");
    const tracks = [...container.querySelectorAll("ul.partners-track")];
    expect(tracks.map((t) => t.className)).toEqual([
      "partners-track partners-track--left",
      "partners-track partners-track--right",
    ]);

    const visible = tracks.map((t) => [...t.querySelectorAll("li:not([aria-hidden]) img")].map((i) => i.getAttribute("alt")));
    expect(visible.map((row) => row.length)).toEqual([8, 9]);
    expect(new Set(visible.flat()).size).toBe(17);
    const MARQUEE_COPIES = marqueeCopies(8);
    expect(MARQUEE_COPIES).toBe(4);
    expect(marqueeCopies(9)).toBe(4);

    // Every track repeats its logo group MARQUEE_COPIES times in the same order;
    // only the first group is exposed to assistive technology.
    tracks.forEach((track, row) => {
      const items = [...track.querySelectorAll("li")];
      const group = visible[row].length;
      expect(items).toHaveLength(group * MARQUEE_COPIES);
      expect(track.querySelectorAll('li[aria-hidden="true"]')).toHaveLength(group * (MARQUEE_COPIES - 1));
      const srcs = items.map((li) => li.querySelector("img")!.getAttribute("src"));
      for (let copy = 1; copy < MARQUEE_COPIES; copy++) {
        expect(srcs.slice(copy * group, (copy + 1) * group)).toEqual(srcs.slice(0, group));
      }
      for (const li of items.slice(group)) expect(li.querySelector("img")!.getAttribute("alt")).toBe("");
    });
  });

  it("travels exactly one logo group per cycle and covers screens up to 2560px", () => {
    const { container } = renderPartners("en");
    const css = container.querySelector("style")!.textContent!;
    const travel = "translateX(calc(-100% / var(--partners-copies)))";
    expect(css).toContain(`partners-left { from { transform: translateX(0); } to { transform: ${travel}; } }`);
    expect(css).toContain(`partners-right { from { transform: ${travel}; } to { transform: translateX(0); } }`);
    expect(css).toContain("partners-left 40s linear infinite");
    expect(css).toContain("partners-right 40s linear infinite");
    expect(css).toMatch(/prefers-reduced-motion: reduce[\s\S]*animation: none/);

    // The approved 8 / 9 logo rows keep 4 copies and the 40s cycle.
    const tracks = [...container.querySelectorAll<HTMLElement>("ul.partners-track")];
    expect(tracks.map((t) => t.getAttribute("data-copies"))).toEqual(["4", "4"]);
    expect(tracks.map((t) => t.style.animationDuration)).toEqual(["40s", "40s"]);
    expect(tracks.map((t) => t.style.getPropertyValue("--partners-copies"))).toEqual(["4", "4"]);

    // Pills are fixed-width (165px + 2 x 8px margin), so a group's width is known
    // without layout. A track covers the row while visible width <= (copies - 1) x group.
    const pill = container.querySelector("ul.partners-track li")!;
    expect(pill.className).toContain("sm:w-[165px]");
    expect(pill.className).toContain("sm:mx-2");
    expect((4 - 1) * 8 * 181).toBeGreaterThanOrEqual(2560);
  });

  it.each([1, 2, 3, 5, 8, 9, 17, 30])("covers 2560px and 3440px at any record count (%i logos)", (n) => {
    const copies = marqueeCopies(n);
    expect(copies).toBeGreaterThanOrEqual(2);
    expect((copies - 1) * n * 181).toBeGreaterThanOrEqual(3440);
    expect(marqueeDuration(n)).toBeLessThanOrEqual(40);
    expect(marqueeDuration(n)).toBeGreaterThan(0);
  });

  it("renders a short row with its own copy count and keeps only the first group exposed", () => {
    const { container } = renderPartners("en", { rowOne: logos(2, "s"), rowTwo: [] });
    const tracks = container.querySelectorAll("ul.partners-track");
    expect(tracks).toHaveLength(1);
    expect(tracks[0].className).toContain("partners-track--left");
    expect(tracks[0].querySelectorAll("li")).toHaveLength(2 * marqueeCopies(2));
    expect(tracks[0].querySelectorAll("li:not([aria-hidden])")).toHaveLength(2);
  });

  it("a populated row two alone keeps its opposing direction", () => {
    const { container } = renderPartners("ar", { rowOne: [], rowTwo: logos(3, "r") });
    const tracks = [...container.querySelectorAll("ul.partners-track")];
    expect(tracks.map((t) => t.className)).toEqual(["partners-track partners-track--right"]);
  });

  it("marquee rows stay LTR inside an RTL page", () => {
    const { container } = renderPartners("ar");
    expect([...container.querySelectorAll(".partners-marquee")].every((m) => m.getAttribute("dir") === "ltr")).toBe(true);
  });

  it.each(["empty", "error"] as const)("%s CMS state: no rows, no images, heading and glow stay, no static logos", (status) => {
    const { container } = renderPartners("en", { rowOne: [], rowTwo: [] }, status);
    const section = container.querySelector("section")!;
    expect(section.getAttribute("data-partners-status")).toBe(status);
    expect(container.querySelectorAll("img, ul, .partners-marquee")).toHaveLength(0);
    expect(container.querySelector("h2")!.textContent).toBe(copyOf("en").title);
    expect(section.querySelector('div[aria-hidden="true"][class*="radial-gradient"]')).not.toBeNull();
    expect(container.innerHTML).not.toContain("/assets/partners/");
  });
  describe("reduced motion keeps every logo visible", () => {
    const START = "@media (prefers-reduced-motion: reduce) {";
    const reducedBlock = (css: string) => {
      const from = css.indexOf(START);
      return css.slice(from, css.indexOf("\n        }", from) + "\n        }".length);
    };

    it("wraps the one real set, unmasked, and drops only the aria-hidden repeats", () => {
      const { container } = renderPartners("en");
      const css = container.querySelector("style")!.textContent!;
      const reduced = reducedBlock(css);
      expect(reduced).toContain("animation: none");
      expect(reduced).toMatch(/.partners-track {[^}]*flex-wrap: wrap/);
      expect(reduced).toMatch(/.partners-track {[^}]*justify-content: center/);
      expect(reduced).toMatch(/.partners-marquee {[^}]*mask-image: none/);
      // Only the duplicated copies (already aria-hidden) are hidden: the first copy has every logo.
      expect(reduced).toContain('.partners-track > li[aria-hidden="true"] { display: none; }');
      const first = [...container.querySelectorAll("ul.partners-track")].map(
        (t) => t.querySelectorAll("li:not([aria-hidden])").length,
      );
      expect(first).toEqual([8, 9]);
    });

    it("leaves the normal-motion rules outside the reduced-motion block", () => {
      const css = renderPartners("en").container.querySelector("style")!.textContent!;
      const outside = css.replace(reducedBlock(css), "");
      expect(outside).toContain("partners-left 40s linear infinite");
      expect(outside).toContain("width: max-content");
      expect(outside).toContain("mask-image: linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent)");
      expect(outside).not.toContain("flex-wrap: wrap");
      expect(outside).not.toContain("display: none");
    });

    it("keeps the rows LTR so an RTL page does not mirror the wrapped order", () => {
      const { container } = renderPartners("ar");
      expect([...container.querySelectorAll(".partners-marquee")].every((m) => m.getAttribute("dir") === "ltr")).toBe(true);
    });
  });

  it("shrinks pills on mobile so 3-4 show at 375px without distorting logos", () => {
    const { container } = renderPartners("en");
    const pill = container.querySelector("ul.partners-track li")!;
    const img = pill.querySelector("img")!;
    // Mobile base: 100px pill + 2 x 4px margin = 108px, so 375px shows ~3.5 pills.
    expect(pill.className).toMatch(/(^| )w-\[100px\]/);
    expect(pill.className).toMatch(/(^| )mx-1( |$)/);
    expect(375 / 108).toBeGreaterThanOrEqual(3);
    expect(375 / 108).toBeLessThanOrEqual(4);
    // Logo keeps object-contain (original aspect ratio) at both sizes.
    expect(img.className).toContain("object-contain");
    expect(img.className).toMatch(/(^| )w-\[68px\]/);
    expect(img.className).toContain("sm:w-[86px]");
  });
});
