// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getClientLogosSafe = vi.fn();
vi.mock("@/lib/clients", () => ({
  getClientLogosSafe: (l: string) => getClientLogosSafe(l),
  getPartnerLogosSafe: async () => ({ status: "empty", rows: { rowOne: [], rowTwo: [] } }),
}));
// Section copy is covered by home-cms-sections; this file is about the logo row.
vi.mock("@/lib/home-settings", () => ({
  getHomeSettingsSafe: async () => ({ status: "empty", issues: [], settings: { clients: { eyebrow: null, title: null, description: null } } }),
}));
vi.mock("next-intl/server", () => ({
  getLocale: async () => "en",
  getTranslations: async () => (key: string) => key,
}));
vi.mock("next/image", () => ({
  default: ({ src, alt, className, ...rest }: { src: string; alt: string; className?: string; "aria-hidden"?: boolean }) => (
    <img src={src} alt={alt} className={className} aria-hidden={rest["aria-hidden"]} />
  ),
}));
vi.mock("@/components/ui/motion", () => {
  const Box = ({ children, className, as: As = "div" }: { children?: React.ReactNode; className?: string; as?: React.ElementType }) => (
    <As className={className}>{children}</As>
  );
  return { Stagger: Box, StaggerItem: Box };
});
vi.mock("@/components/sections/home-1/shared", () => ({ Eyebrow: ({ children }: { children: React.ReactNode }) => <span>{children}</span> }));

import Clients, { MAX_STATIC_ROW } from "@/components/sections/home-1/clients";

const logos = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `${i}`, src: `/l${i}.png`, alt: `Logo ${i}` }));

async function renderClients(n: number, status: string = n ? "ok" : "empty") {
  getClientLogosSafe.mockResolvedValue({ status, logos: logos(n) });
  return render(await Clients()).container;
}

beforeEach(() => {
  getClientLogosSafe.mockReset();
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  // The ticker reads prefers-reduced-motion (jsdom has no matchMedia): motion allowed.
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(cleanup);

describe("Home clients: variable logo counts keep the approved single-row structure", () => {
  it("the static threshold is the Figma count", () => {
    expect(MAX_STATIC_ROW).toBe(10);
  });

  it.each([1, 4, 9])("%i CMS logos: the original static row (one nowrap row from lg, no ticker)", async (n) => {
    const c = await renderClients(n);
    expect(c.querySelector("[data-clients-layout=ticker]")).toBeNull();
    const row = c.querySelector("section > ul")!;
    expect(row.querySelectorAll("li")).toHaveLength(n);
    expect(row.className).toContain("lg:flex-nowrap");
    // Logos share the row equally; never a wrapped multi-row desktop layout.
    expect(row.className).not.toMatch(/lg:gap-y-4|lg:flex-wrap/);
    expect(row.querySelector("li")!.className).toContain("lg:flex-1");
  });

  it("10 logos from the empty-CMS fallback keep the original static row", async () => {
    const c = await renderClients(10, "empty");
    expect(c.querySelector("[data-clients-layout=ticker]")).toBeNull();
    expect(c.querySelector("section > ul")!.querySelectorAll("li")).toHaveLength(10);
  });

  it.each([10, 11, 18, 40])("%i CMS logos: still one row, as the existing ticker (not shrunk, not wrapped)", async (n) => {
    const c = await renderClients(n);
    const ticker = c.querySelector("[data-clients-layout=ticker]")!;
    expect(ticker).not.toBeNull();
    expect(c.querySelector("section > ul")).toBeNull(); // no static wrapped list
    const track = ticker.querySelector("ul")!;
    expect(track.className).toMatch(/\bflex\b/);
    expect(track.className).toContain("w-max"); // one non-wrapping track
    expect(track.className).not.toContain("flex-wrap");
    // Every CMS logo appears once for readers; the seamless-loop copy is hidden from them.
    const imgs = [...track.querySelectorAll("img")];
    expect(imgs).toHaveLength(n * 2);
    expect(imgs.filter((i) => i.getAttribute("aria-hidden") !== "true")).toHaveLength(n);
    // Fixed 88px height keeps logos at Figma size however many there are.
    expect(imgs[0].className).toContain("h-22");
  });

  it("no CMS logos: the approved static row of ten Figma logos (lib/clients-fallback)", async () => {
    const c = await renderClients(0);
    const imgs = [...c.querySelectorAll("section > ul img")];
    expect(imgs).toHaveLength(10);
    expect(imgs[0].getAttribute("src")).toBe("/assets/clients/moh.svg");
    expect(c.querySelector("[data-clients-layout=ticker]")).toBeNull();
  });
});
