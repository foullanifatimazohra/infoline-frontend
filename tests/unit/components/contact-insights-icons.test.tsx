// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";

/**
 * VIS-17 / VIS-18 / VIS-19: Insights theme icons, Contact route icons and states,
 * Contact "Follow us" platform selection (Figma 636:20346 / 636:21363).
 */
const THEMES = [
  { value: "+26", title: "Culture Excellence", description: "a" },
  { value: "+26", title: "Clarity & Speed", description: "b" },
  { value: "+26", title: "AI & Digital Acceleration", description: "c" },
  { value: "+26", title: "Value Growth", description: "d" },
];
vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => Object.assign((key: string) => `[${key}]`, { raw: () => THEMES, rich: (key: string) => `[${key}]` }),
}));
vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("@/components/sections/home-1/shared", () => ({
  Eyebrow: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/components/ui/motion", () => {
  const Pass = ({ children, className }: { children?: React.ReactNode; className?: string }) => <div className={className}>{children}</div>;
  return { Stagger: Pass, StaggerItem: Pass, SpotlightCard: Pass };
});
vi.mock("framer-motion", () => {
  const Btn = ({ children, onClick, className, ...rest }: Record<string, unknown>) => (
    <button type="button" onClick={onClick as () => void} className={className as string} aria-pressed={rest["aria-pressed"] as boolean}>
      {children as React.ReactNode}
    </button>
  );
  return { motion: new Proxy({}, { get: () => Btn }) };
});

import Themes from "@/components/sections/insights/themes";
import RouteCards from "@/components/sections/contact/route-cards";
import Rail from "@/components/sections/contact/rail";
import { RouteProvider } from "@/components/sections/contact/route-context";
import { BriefcaseIcon, MegaphoneIcon, PartnershipIcon, VendorsIcon } from "@/components/sections/contact/route-icons";
import { CONTACT_SOCIAL_PLATFORMS, contactSocials } from "@/lib/contact-details";
import { FOOTER_SOCIAL_PLATFORMS, footerSocials } from "@/components/layout/footer";

afterEach(cleanup);

describe("Insights Content Themes icons (VIS-17)", () => {
  it("renders the four Figma icons in order, each an existing exported SVG with the baked-in Figma colour", () => {
    const { container } = render(<Themes />);
    const srcs = [...container.querySelectorAll("h3")].map((h) => h.previousElementSibling!.querySelector("img")!.getAttribute("src")!);
    expect(srcs).toEqual([
      "/assets/insights/themes/culture-excellence.svg",
      "/assets/insights/themes/clarity-speed.svg",
      "/assets/insights/themes/ai-digital-acceleration.svg",
      "/assets/insights/themes/value-growth.svg",
    ]);
    for (const s of srcs) {
      const file = `public${s}`;
      expect(existsSync(file)).toBe(true);
      const svg = readFileSync(file, "utf8");
      expect(svg).toContain('viewBox="0 0 28 28"');
      expect(svg).toContain('fill="#157AAC"');
    }
  });

  it("uses the Figma circle: 50px, subtle brand fill, 2px white border, soft shadow", () => {
    const { container } = render(<Themes />);
    const circle = container.querySelector("h3")!.previousElementSibling!;
    expect(circle.className).toContain("size-[50px]");
    expect(circle.className).toContain("border-2 border-white");
    expect(circle.className).toContain("bg-[#ecf4f9]");
    expect(circle.className).toContain("drop-shadow-[0px_8px_6px_rgba(71,75,85,0.08)]");
  });
});

describe("Contact route icons and states (VIS-18)", () => {
  const dOf = (el: Element) => [...el.querySelectorAll("path")].map((p) => p.getAttribute("d"));
  const expected = [BriefcaseIcon, PartnershipIcon, VendorsIcon, MegaphoneIcon].map((I) => {
    const { container } = render(<I />);
    const d = dOf(container);
    cleanup();
    return d;
  });
  const circleOf = (btn: HTMLElement) => btn.querySelector("svg")!.parentElement!;

  it("maps the four routes to the four Figma icons, all distinct", () => {
    expect(new Set(expected.map((d) => d.join("|"))).size).toBe(4);
    render(
      <RouteProvider>
        <RouteCards email="a@b.test" />
      </RouteProvider>,
    );
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(4);
    buttons.forEach((b, i) => expect(dOf(b.querySelector("svg")!)).toEqual(expected[i]));
  });

  it("icons are painted with currentColor, so the card state colours them", () => {
    const { container } = render(<BriefcaseIcon />);
    expect([...container.querySelectorAll("path")].every((p) => p.getAttribute("fill") === "currentColor")).toBe(true);
  });

  it("the selected card has the blue circle + black icon; selecting another moves it (not hardcoded to route A)", () => {
    render(
      <RouteProvider>
        <RouteCards email="a@b.test" />
      </RouteProvider>,
    );
    const buttons = screen.getAllByRole("button");
    const isActive = (b: HTMLElement) => circleOf(b).className.includes("bg-brandblue-500") && circleOf(b).className.includes("text-black");
    const isInactive = (b: HTMLElement) => circleOf(b).className.includes("bg-[#eceff1]") && circleOf(b).className.includes("text-slate-500");
    expect(buttons.map(isActive)).toEqual([true, false, false, false]);
    for (let i = 0; i < 4; i++) {
      fireEvent.click(buttons[i]);
      expect(buttons.map(isActive)).toEqual(buttons.map((_, j) => j === i));
      expect(buttons.map(isInactive)).toEqual(buttons.map((_, j) => j !== i));
      expect(buttons[i].getAttribute("aria-pressed")).toBe("true");
    }
  });
});

describe("Contact Follow us platforms (VIS-19)", () => {
  const all = ["instagram", "x", "youtube", "facebook", "linkedin"].map((platform) => ({
    platform,
    url: `https://example.test/${platform}`,
    label: platform.toUpperCase(),
  }));

  it("selects exactly LinkedIn, X, Facebook, in that order, by stable platform id", () => {
    expect(CONTACT_SOCIAL_PLATFORMS).toEqual(["linkedin", "x", "facebook"]);
    expect(contactSocials(all).map((s) => s.platform)).toEqual(["linkedin", "x", "facebook"]);
    expect(contactSocials(all)[0].url).toBe("https://example.test/linkedin");
  });

  it("keeps the first record per platform and tolerates missing platforms", () => {
    const dup = [...all, { platform: "x", url: "https://example.test/x-2", label: "X2" }];
    expect(contactSocials(dup).find((s) => s.platform === "x")!.url).toBe("https://example.test/x");
    expect(contactSocials(all.filter((s) => s.platform !== "linkedin")).map((s) => s.platform)).toEqual(["x", "facebook"]);
    expect(contactSocials([])).toEqual([]);
  });

  it("the footer keeps its own order (X, LinkedIn, Facebook, Instagram): independent lists", () => {
    expect(FOOTER_SOCIAL_PLATFORMS).toEqual(["x", "linkedin", "facebook", "instagram"]);
    expect(footerSocials(all).map((s) => s.platform)).toEqual(["x", "linkedin", "facebook", "instagram"]);
  });

  it("the Contact rail renders three external links with the CMS URLs and labels, no Instagram/YouTube", () => {
    render(<Rail contact={{ email: "a@b.c", phone: "+968 1" }} socials={all} />);
    const card = screen.getByText("[social.title]").parentElement!;
    const links = within(card).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("aria-label"))).toEqual(["LINKEDIN", "X", "FACEBOOK"]);
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "https://example.test/linkedin",
      "https://example.test/x",
      "https://example.test/facebook",
    ]);
    links.forEach((a) => {
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("rel")).toBe("noopener noreferrer");
    });
  });

  it("QA-01: Figma 636:21503 styling: #eceff1 circle (slate-50), #455a64 glyphs (slate-700), per-platform glyph sizes, hover kept", () => {
    render(<Rail contact={{ email: "a@b.c", phone: "+968 1" }} socials={all} />);
    const links = within(screen.getByText("[social.title]").parentElement!).getAllByRole("link");
    links.forEach((a) => {
      expect(a.className).toContain("size-10");
      expect(a.className).toContain("rounded-full");
      expect(a.className).toContain("bg-slate-50");
      expect(a.className).toContain("text-slate-700");
      expect(a.className).toContain("hover:bg-brandblue-500");
      expect(a.className).not.toMatch(/bg-slate-100|text-slate-500/);
      expect(a.querySelector("path")!.getAttribute("fill")).toBe("currentColor");
    });
    const size = (a: HTMLElement) => [a.querySelector("svg")!.getAttribute("width"), a.querySelector("svg")!.getAttribute("height")];
    expect(links.map(size)).toEqual([["16", "16"], ["19.57", "20"], ["10.3854", "20"]]);
  });

  it("the card stays hidden when the CMS has none of the three platforms", () => {
    render(<Rail contact={{ email: "a@b.c", phone: "+968 1" }} socials={all.filter((s) => s.platform === "instagram")} />);
    expect(screen.queryByText("[social.title]")).toBeNull();
  });
});
