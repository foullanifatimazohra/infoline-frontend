// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getHomeCapabilities = vi.fn();
const getHomeIndustries = vi.fn();
const getHomeSettingsSafe = vi.fn();
vi.mock("@/lib/home-settings", () => ({ getHomeSettingsSafe: (l: string) => getHomeSettingsSafe(l) }));
vi.mock("@/lib/home", () => ({
  getHomeCapabilities: (l: string) => getHomeCapabilities(l),
  getHomeIndustries: (l: string) => getHomeIndustries(l),
}));
vi.mock("next-intl/server", () => ({
  getLocale: async () => "ar",
  getTranslations: async () => (key: string) => key,
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => <img data-icon={src} src={src} alt={alt} />,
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
  return { Stagger: Box, StaggerItem: Box };
});
vi.mock("@/components/sections/home-1/shared", () => ({
  Eyebrow: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  sectionTitle: "",
}));
vi.mock("@/components/sections/home-1/glow-card", () => ({ default: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
vi.mock("@/components/sections/home-1/industry-cards", () => ({
  default: ({ items }: { items: { id: string; href: string }[] }) => (
    <ul data-testid="rail">
      {items.map((i) => (
        <li key={i.id} data-href={i.href} />
      ))}
    </ul>
  ),
}));

import WhatWeDo from "@/components/sections/home-1/what-we-do";
import Industries from "@/components/sections/home-1/industries";

const noCopy = { eyebrow: null, title: null, description: null };
const settingsWith = (over: Record<string, unknown> = {}) => ({
  status: "ok",
  issues: [],
  settings: { whatWeDo: noCopy, industries: noCopy, ...over },
});

beforeEach(() => {
  getHomeCapabilities.mockReset();
  getHomeIndustries.mockReset();
  getHomeSettingsSafe.mockReset();
  getHomeSettingsSafe.mockResolvedValue(settingsWith());
});
afterEach(cleanup);

const cap = (n: number, over = {}) =>
  Array.from({ length: n }, (_, i) => ({ id: `s${i}`, title: `Solution ${i}`, description: `Desc ${i}`, icon: `/i${i}.svg`, href: `/solutions#cat-s${i}`, ...over }));

describe("Home › What we do (CMS)", () => {
  it("renders one linked card per CMS solution with the requested locale", async () => {
    getHomeCapabilities.mockResolvedValue({ status: "ok", items: cap(3) });
    const { container } = render(await WhatWeDo());
    expect(getHomeCapabilities).toHaveBeenCalledWith("ar");
    expect(container.querySelectorAll("ul > li")).toHaveLength(3);
    expect(screen.getByRole("link", { name: /Solution 1/ }).getAttribute("href")).toBe("/solutions#cat-s1");
  });

  it("follows the CMS count (10 records, 10 cards)", async () => {
    getHomeCapabilities.mockResolvedValue({ status: "ok", items: cap(10) });
    const { container } = render(await WhatWeDo());
    expect(container.querySelectorAll("ul > li")).toHaveLength(10);
  });

  it("omits an empty description and a missing icon rather than inventing them", async () => {
    getHomeCapabilities.mockResolvedValue({ status: "ok", items: cap(1, { description: null, icon: null }) });
    const { container } = render(await WhatWeDo());
    expect(container.querySelector("p")?.textContent).not.toBe("null");
    expect(container.querySelectorAll("li p")).toHaveLength(0);
    expect(container.querySelector("[data-icon]")).toBeNull();
  });

  it.each(["empty", "error"])("renders no section (and no static cards) when the CMS is %s", async (status) => {
    getHomeCapabilities.mockResolvedValue({ status, items: [] });
    const { container } = render(await WhatWeDo());
    expect(container.innerHTML).toBe("");
  });
});

describe("Home › What we do heading (CMS Home Settings)", () => {
  it("renders eyebrow, title and description from the settings of the page locale", async () => {
    getHomeCapabilities.mockResolvedValue({ status: "ok", items: cap(2) });
    getHomeSettingsSafe.mockResolvedValue(
      settingsWith({ whatWeDo: { eyebrow: "ما نقدمه", title: "عنوان", description: "وصف" } }),
    );
    const { container } = render(await WhatWeDo());
    expect(getHomeSettingsSafe).toHaveBeenCalledWith("ar");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("عنوان");
    expect(container.textContent).toContain("ما نقدمه");
    expect(container.textContent).toContain("وصف");
  });

  it("omits only the unfilled heading parts; cards still render", async () => {
    getHomeCapabilities.mockResolvedValue({ status: "ok", items: cap(2) });
    getHomeSettingsSafe.mockResolvedValue(settingsWith({ whatWeDo: { eyebrow: null, title: "Only title", description: null } }));
    const { container } = render(await WhatWeDo());
    expect(container.querySelectorAll("h2")).toHaveLength(1);
    expect(container.querySelectorAll("section > div > div > p")).toHaveLength(0);
    expect(container.querySelectorAll("ul > li")).toHaveLength(2);
  });

  it("renders no heading at all (and no static one) when the CMS has no copy or failed", async () => {
    getHomeCapabilities.mockResolvedValue({ status: "ok", items: cap(2) });
    for (const result of [settingsWith(), { status: "error", issues: [], settings: { whatWeDo: noCopy } }]) {
      getHomeSettingsSafe.mockResolvedValue(result);
      const { container, unmount } = render(await WhatWeDo());
      expect(container.querySelector("h2")).toBeNull();
      expect(container.querySelectorAll("ul > li")).toHaveLength(2);
      unmount();
    }
  });
});

describe("Home › Industries (CMS)", () => {
  const items = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `i${i}`, title: `T${i}`, description: null, image: null, href: `/industries#sec-i${i}` }));

  it("passes every CMS record (and its anchor) to the rail", async () => {
    getHomeIndustries.mockResolvedValue({ status: "ok", items: items(7) });
    render(await Industries());
    expect(getHomeIndustries).toHaveBeenCalledWith("ar");
    const lis = screen.getByTestId("rail").querySelectorAll("li");
    expect(lis).toHaveLength(7);
    expect(lis[3].getAttribute("data-href")).toBe("/industries#sec-i3");
  });

  it.each(["empty", "error"])("renders no section when the CMS is %s", async (status) => {
    getHomeIndustries.mockResolvedValue({ status, items: [] });
    const { container } = render(await Industries());
    expect(container.innerHTML).toBe("");
  });

  it("takes the heading from Home Settings and omits it when unfilled", async () => {
    getHomeIndustries.mockResolvedValue({ status: "ok", items: items(2) });
    getHomeSettingsSafe.mockResolvedValue(
      settingsWith({ industries: { eyebrow: "Sectors", title: "Pick a sector", description: "Intro" } }),
    );
    const first = render(await Industries());
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Pick a sector");
    expect(first.container.textContent).toContain("Intro");
    first.unmount();

    getHomeSettingsSafe.mockResolvedValue(settingsWith());
    const second = render(await Industries());
    expect(second.container.querySelector("h2")).toBeNull();
    expect(screen.getByTestId("rail").querySelectorAll("li")).toHaveLength(2);
  });
});

describe("Home › What we do grid layout", () => {
  const spans = (container: HTMLElement) => [...container.querySelectorAll("ul > li")].map((li) => li.className.match(/lg:col-span-(\d)/)?.[1]);

  it("nine cards are a uniform 3x3 grid (Figma 636:22628); eight keep the two wide cards", async () => {
    getHomeCapabilities.mockResolvedValue({ status: "ok", items: cap(9) });
    expect(spans(render(await WhatWeDo()).container)).toEqual(Array(9).fill("2"));
    cleanup();
    getHomeCapabilities.mockResolvedValue({ status: "ok", items: cap(8) });
    expect(spans(render(await WhatWeDo()).container)).toEqual(["3", "3", "2", "2", "2", "2", "2", "2"]);
  });
});
