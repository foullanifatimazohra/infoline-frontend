// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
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
});
