// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getHomeSettingsSafe = vi.fn();
vi.mock("@/lib/home-settings", () => ({ getHomeSettingsSafe: (l: string) => getHomeSettingsSafe(l) }));
vi.mock("next-intl/server", () => ({ getLocale: async () => "ar" }));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/ui/motion", () => {
  const Box = ({ children, className, as: As = "div" }: { children?: React.ReactNode; className?: string; as?: React.ElementType }) => (
    <As className={className}>{children}</As>
  );
  return { Stagger: Box, StaggerItem: Box, CountUp: ({ value }: { value: string }) => <span>{value}</span> };
});

import Hero from "@/components/sections/home-1/hero";

const filled = {
  hero: {
    headlineLead: "Lead",
    headlineAccent: "Accent",
    description: "Description",
    image: { src: "https://cms.example.test/h.jpg", alt: "Alt" },
    primaryCta: { label: "Primary", href: "/contact" },
    secondaryCta: { label: "Secondary", href: "https://example.com" },
  },
  stats: [
    { value: "22", unit: "yrs", label: "Since 2004" },
    { value: "68", unit: null, label: "Clients" },
  ],
};
const emptyHero = { headlineLead: null, headlineAccent: null, description: null, image: null, primaryCta: null, secondaryCta: null };
const result = (settings: unknown, status = "ok") => ({ status, issues: [], settings });

beforeEach(() => getHomeSettingsSafe.mockReset());
afterEach(cleanup);

describe("Home › Hero (CMS Home Settings)", () => {
  it("renders CMS copy, image, CTAs and stats for the page locale", async () => {
    getHomeSettingsSafe.mockResolvedValue(result(filled));
    const { container } = render(await Hero());
    expect(getHomeSettingsSafe).toHaveBeenCalledWith("ar");
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe("Lead Accent");
    expect(h1.querySelector("span")?.textContent).toBe("Accent"); // accent styling preserved
    expect(screen.getByText("Description")).toBeTruthy();
    expect(screen.getByRole("img").getAttribute("src")).toBe("https://cms.example.test/h.jpg");
    expect(screen.getByRole("link", { name: "Primary" }).getAttribute("href")).toBe("/contact");
    expect(screen.getByRole("link", { name: "Secondary" }).getAttribute("href")).toBe("https://example.com");
    expect([...container.querySelectorAll("ul > li")].map((li) => li.textContent)).toEqual(["22yrsSince 2004", "68Clients"]);
  });

  it("keeps the section frame but omits every unfilled element (no static fallback)", async () => {
    getHomeSettingsSafe.mockResolvedValue(result({ hero: emptyHero, stats: [] }, "empty"));
    const { container } = render(await Hero());
    expect(container.querySelector("section")).not.toBeNull();
    expect(container.querySelector("h1")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("a")).toBeNull();
    expect(container.querySelector("ul")).toBeNull();
    expect(container.querySelector("p")).toBeNull();
    expect(container.textContent).toBe("");
  });

  it("renders a CMS failure like empty content", async () => {
    getHomeSettingsSafe.mockResolvedValue(result({ hero: emptyHero, stats: [] }, "error"));
    const { container } = render(await Hero());
    expect(container.querySelector("section")).not.toBeNull();
    expect(container.textContent).toBe("");
  });

  it("renders a single CTA, or a headline with only one part, without stray markup", async () => {
    getHomeSettingsSafe.mockResolvedValue(
      result({ hero: { ...emptyHero, headlineAccent: "Only accent", secondaryCta: filled.hero.secondaryCta }, stats: [] }),
    );
    const { container } = render(await Hero());
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Only accent");
    expect(container.querySelectorAll("a")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Secondary" })).toBeTruthy();
  });
});
