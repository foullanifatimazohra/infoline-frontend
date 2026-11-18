// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => `[${key}]`,
  useLocale: () => "en",
}));
vi.mock("next/image", () => ({
  default: ({ src, alt, ...rest }: { src: string; alt: string; fill?: boolean; priority?: boolean }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} {...Object.fromEntries(Object.entries(rest).filter(([k]) => k !== "fill" && k !== "priority"))} />
  ),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/sections/home-1/shared", () => ({
  Eyebrow: ({ children }: { children: React.ReactNode }) => <span data-eyebrow>{children}</span>,
  PillButton: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("@/components/ui/band-video-backdrop", () => ({ default: () => <div data-testid="band-backdrop" /> }));
vi.mock("@/components/ui/cms-icon", () => ({
  default: ({ src }: { src: string }) => <span data-testid="cms-icon" data-src={src} />,
}));
vi.mock("@/hooks/use-media-query", () => ({ useMediaQuery: () => false }));
vi.mock("framer-motion", () => ({
  motion: { div: ({ children, className }: { children?: React.ReactNode; className?: string }) => <div className={className}>{children}</div> },
  useReducedMotion: () => true,
  useScroll: () => ({ scrollYProgress: {} }),
  useTransform: () => 0,
}));
vi.mock("@/components/ui/motion", () => {
  const Box = ({ children, className, as: As = "div" }: { children?: React.ReactNode; className?: string; as?: React.ElementType }) => (
    <As className={className}>{children}</As>
  );
  return {
    Stagger: Box,
    StaggerItem: Box,
    Reveal: Box,
    CountUp: ({ value }: { value: string }) => <span>{value}</span>,
    MaskText: ({ as: As = "h2", segments }: { as?: React.ElementType; segments: { text: string }[] }) => (
      <As>{segments.map((s) => s.text).join(" ")}</As>
    ),
  };
});

import Hero from "@/components/sections/careers/hero";
import Capability from "@/components/sections/careers/capability";
import Learn from "@/components/sections/careers/learn";
import Traits from "@/components/sections/careers/traits";
import Cta from "@/components/sections/careers/cta";
import { EMPTY_CAREERS_PAGE } from "@/lib/careers-page";

afterEach(cleanup);
const EMPTY = EMPTY_CAREERS_PAGE;

describe("Careers › Hero", () => {
  it("renders CMS copy and the CMS photo; the button is the fixed UI control", () => {
    render(<Hero data={{ eyebrow: "Eyebrow", title: "Title", description: "Desc", image: { src: "https://cms/h.jpg", alt: "" } }} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Title");
    expect(screen.getByText("Eyebrow")).toBeTruthy();
    expect(screen.getByText("Desc")).toBeTruthy();
    expect(screen.getByTestId("careers-hero-image").getAttribute("src")).toBe("https://cms/h.jpg");
    expect(screen.getByRole("link", { name: "[hero.cta.label]" }).getAttribute("href")).toBe("[hero.cta.href]");
  });

  it("keeps the decorative backdrop and button but omits every empty text element", () => {
    render(<Hero data={EMPTY.hero} />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByText(/Careers|Build your career/)).toBeNull();
    expect(screen.getByTestId("careers-hero-image").getAttribute("src")).toBe("/assets/careers/hero-bg.svg");
    expect(screen.getByRole("link", { name: "[hero.cta.label]" })).toBeTruthy();
  });
});

describe("Careers › Capability", () => {
  it("renders heading, intro and figures over captions", () => {
    const { container } = render(
      <Capability data={{ heading: "H", intro: "Intro", items: [{ value: "80%+", label: "A" }, { value: "100%", label: "B" }, { value: "45", label: "C" }] }} />,
    );
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("H");
    expect(screen.getByText("Intro")).toBeTruthy();
    expect(screen.getByText("[capability.eyebrow]")).toBeTruthy();
    expect([...container.querySelectorAll("ul > li")].map((li) => li.textContent)).toEqual(["80%+A", "100%B", "45C"]);
  });
  it("keeps the approved three-column grid for three figures and flows any other count", () => {
    const one = { value: "1", label: "x" };
    const three = render(<Capability data={{ heading: null, intro: null, items: [one, one, one] }} />).container.querySelector("ul")!;
    expect(three.className).toContain("lg:grid-cols-[207px_303px_207px]");
    cleanup();
    const two = render(<Capability data={{ heading: null, intro: null, items: [one, one] }} />).container.querySelector("ul")!;
    expect(two.className).not.toContain("207px_303px_207px");
  });
  it("renders only the fixed label when empty", () => {
    const { container } = render(<Capability data={EMPTY.capability} />);
    expect(container.querySelector("h2, p, ul")).toBeNull();
    expect(screen.getByText("[capability.eyebrow]")).toBeTruthy();
  });
});

describe("Careers › Why join", () => {
  const benefits = [
    { title: "Growth", description: "hidden description", icon: { src: "https://cms/i1.png", alt: "" } },
    { title: "No icon", description: null, icon: null },
  ];
  it("renders heading, intro and one card per benefit with its CMS icon; the description is not drawn", () => {
    const { container } = render(<Learn data={{ heading: "Why", intro: "Intro", benefits }} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Why");
    expect(screen.getByText("Intro")).toBeTruthy();
    expect([...container.querySelectorAll("ul > li")].map((li) => li.textContent)).toEqual(["Growth", "No icon"]);
    expect(screen.getAllByTestId("cms-icon").map((e) => e.getAttribute("data-src"))).toEqual(["https://cms/i1.png"]);
    expect(document.body.textContent).not.toContain("hidden description");
  });
  it("keeps the glass CTA, with the talent-network button disabled and never a link", () => {
    render(<Learn data={{ heading: null, intro: null, benefits: [] }} />);
    expect(screen.getByRole("button", { name: "[learn.cta.secondary.label]" }).hasAttribute("disabled")).toBe(true);
    expect(screen.queryByRole("link", { name: "[learn.cta.secondary.label]" })).toBeNull();
    expect(screen.getByText("[learn.eyebrow]")).toBeTruthy();
  });
  it("renders no heading, intro or cards when empty", () => {
    const { container } = render(<Learn data={EMPTY.whyJoin} />);
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
    expect(container.querySelector("ul")).toBeNull();
  });
});

describe("Careers › Traits", () => {
  it("renders heading and one pill per title; intro and descriptions stay out (no design slot)", () => {
    const { container } = render(
      <Traits data={{ heading: "Traits", intro: "hidden intro", items: [{ title: "Service", description: "hidden d" }, { title: "Accuracy", description: null }] }} />,
    );
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Traits");
    expect([...container.querySelectorAll("ul > li")].map((li) => li.textContent)).toEqual(["Service", "Accuracy"]);
    expect(container.querySelectorAll("ul > li img")).toHaveLength(2);
    expect(document.body.textContent).not.toMatch(/hidden/);
  });
  it("cycles the decorative glyphs for long lists", () => {
    const items = Array.from({ length: 7 }, (_, i) => ({ title: `T${i}`, description: null }));
    const { container } = render(<Traits data={{ heading: null, intro: null, items }} />);
    const srcs = [...container.querySelectorAll("ul > li img")].map((i) => i.getAttribute("src"));
    expect(srcs[6]).toBe(srcs[0]);
  });
  it("renders only the fixed label when empty", () => {
    const { container } = render(<Traits data={EMPTY.traits} />);
    expect(container.querySelector("h2, ul")).toBeNull();
    expect(screen.getByText("[traits.eyebrow]")).toBeTruthy();
  });
});

describe("Careers › closing CTA", () => {
  it("renders heading, description and both buttons with their targets", () => {
    render(
      <Cta
        data={{
          heading: "Heading",
          description: "Desc",
          primary: { label: "Apply", href: "/contact" },
          secondary: { label: "Roles", href: "#vacancies" },
        }}
      />,
    );
    expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("Heading");
    expect(screen.getByText("Desc")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Apply" }).getAttribute("href")).toBe("/contact");
    expect(screen.getByRole("link", { name: "Roles" }).getAttribute("href")).toBe("#vacancies");
  });
  it("renders just the button the CMS completed", () => {
    render(<Cta data={{ heading: null, description: null, primary: null, secondary: { label: "Only", href: "/x" } }} />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.queryByRole("heading")).toBeNull();
  });
  it("keeps the band and its footage when empty", () => {
    const { container } = render(<Cta data={EMPTY.closingCta} />);
    expect(screen.getByTestId("band-backdrop")).toBeTruthy();
    expect(container.querySelector("h3, p, a, button")).toBeNull();
  });
});
