// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({ src, alt, className }: { src: string; alt: string; className?: string }) => <img src={src} alt={alt} className={className} />,
  getImageProps: ({ src }: { src: string }) => ({ props: { src } }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("@/hooks/use-media-query", () => ({ useMediaQuery: () => true }));

import IndustryCards from "@/components/sections/home-1/industry-cards";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(cleanup);

describe("Home › IndustryCards with incomplete CMS records", () => {
  it("renders a card without a photo or summary (no broken image, no 'null')", () => {
    const { container } = render(
      <IndustryCards exploreLabel="Explore" items={[{ id: "healthcare", title: "Healthcare", description: null, image: null, href: "/industries#sec-healthcare" }]} />,
    );
    expect(container.querySelectorAll("img[src]:not([src^='/assets/home-1/industries'])")).toHaveLength(0);
    expect(container.textContent).toContain("Healthcare");
    expect(container.textContent).not.toContain("null");
    expect(container.querySelector("a")?.getAttribute("href")).toBe("/industries#sec-healthcare");
  });

  it("renders the CMS photo when present", () => {
    const { container } = render(
      <IndustryCards exploreLabel="Explore" items={[{ id: "a", title: "A", description: "d", image: "https://cms.infoline.om/x.png", href: "/industries#sec-a" }]} />,
    );
    expect(container.querySelector("img[src='https://cms.infoline.om/x.png']")).not.toBeNull();
  });

  it("VIS-04: shows the Figma icon while the CMS has none, the CMS icon when present, the neutral glyph otherwise", () => {
    const base = { description: null, image: null };
    const { container } = render(
      <IndustryCards
        exploreLabel="Explore"
        items={[
          { ...base, id: "a", title: "A", figmaIcon: "/assets/home-1/sector-icons/telecom-technology.svg", href: "/a" },
          { ...base, id: "b", title: "B", icon: "https://cms.infoline.om/i.png", figmaIcon: "/assets/home-1/sector-icons/x.svg", href: "/b" },
          { ...base, id: "c", title: "C", href: "/c" },
        ]}
      />,
    );
    const srcs = [...container.querySelectorAll("img")].map((i) => i.getAttribute("src"));
    expect(srcs).toContain("/assets/home-1/sector-icons/telecom-technology.svg");
    expect(srcs).not.toContain("/assets/home-1/sector-icons/x.svg"); // CMS icon wins
  });

  it("VIS-03: a collapsed pill carries its Figma crop focus; the open card and unfocused cards do not", () => {
    const { container } = render(
      <IndustryCards
        exploreLabel="Explore"
        items={[
          { id: "a", title: "A", description: null, image: "/p/a.webp", collapsedFocusX: 10, href: "/a" },
          { id: "b", title: "B", description: null, image: "/p/b.webp", collapsedFocusX: 65.4, href: "/b" },
          { id: "c", title: "C", description: null, image: "/p/c.webp", href: "/c" },
        ]}
      />,
    );
    const cls = (src: string) => container.querySelector(`img[src='${src}']`)?.getAttribute("class") ?? "";
    expect(cls("/p/b.webp")).toContain("lg:[object-position:var(--fx)_50%]");
    expect(cls("/p/a.webp")).not.toContain("lg:[object-position"); // open card: centre crop
    // QA-05: reduced motion keeps only the original transform transition; the crop change itself is not animated.
    expect(cls("/p/b.webp")).toContain("transition-[transform,object-position]");
    expect(cls("/p/b.webp")).toContain("motion-reduce:transition-[transform]");
    expect(cls("/p/c.webp")).not.toContain("lg:[object-position");
  });
});
