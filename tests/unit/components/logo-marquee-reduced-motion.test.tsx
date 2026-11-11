// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let reduced = false;
vi.mock("next/image", () => ({
  default: ({ src, alt, className, ...rest }: { src: string; alt: string; className?: string; "aria-hidden"?: boolean }) => (
    <img src={src} alt={alt} className={className} aria-hidden={rest["aria-hidden"]} />
  ),
}));

import LogoMarquee from "@/components/ui/logo-marquee";

const logos = (n: number) => Array.from({ length: n }, (_, i) => ({ src: `/l${i}.png`, alt: `Logo ${i}` }));

beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduced && query.includes("prefers-reduced-motion"),
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
});
afterEach(cleanup);

describe("LogoMarquee reduced motion", () => {
  it.each([3, 11, 40])("%i logos: every logo is present once, exposed and not clipped", (n) => {
    reduced = true;
    const { container } = render(<LogoMarquee logos={logos(n)} />);
    const imgs = container.querySelectorAll("img");
    expect(imgs).toHaveLength(n); // one set, no hidden duplicate
    for (const img of imgs) expect(img.getAttribute("aria-hidden")).toBeNull();
    expect(new Set([...imgs].map((i) => i.alt)).size).toBe(n);
    const list = container.querySelector("ul")!;
    expect(list.className).toContain("flex-wrap");
    expect(list.className).not.toContain("w-max"); // no unbounded track
    expect((container.firstElementChild as HTMLElement).style.overflow).not.toBe("hidden");
    expect(container.firstElementChild!.className).not.toContain("overflow-hidden");
  });

  it("motion allowed: keeps the animated single-row ticker (doubled set, clipped)", () => {
    reduced = false;
    const { container } = render(<LogoMarquee logos={logos(11)} />);
    const list = container.querySelector("ul")!;
    expect(list.className).toContain("w-max");
    expect(list.className).not.toContain("flex-wrap");
    expect(container.querySelectorAll("img")).toHaveLength(22);
    expect(container.querySelectorAll("img[aria-hidden=true]")).toHaveLength(11);
    expect((container.firstElementChild as HTMLElement).style.overflow).toBe("hidden");
  });
});
