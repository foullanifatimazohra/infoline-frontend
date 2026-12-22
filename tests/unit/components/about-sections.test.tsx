// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => `[${key}]` }));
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
}));
vi.mock("@/components/ui/band-video-backdrop", () => ({ default: () => <div data-testid="band-backdrop" /> }));
vi.mock("@/components/ui/motion", () => {
  const Box = ({ children, className, as: As = "div" }: { children?: React.ReactNode; className?: string; as?: React.ElementType }) => (
    <As className={className}>{children}</As>
  );
  return {
    Stagger: Box,
    StaggerItem: Box,
    Reveal: Box,
    Parallax: Box,
    CountUp: ({ value }: { value: string }) => <span>{value}</span>,
    MaskText: ({ as: As = "h2", segments }: { as?: React.ElementType; segments: { text: string }[] }) => (
      <As>{segments.map((s) => s.text).join(" ")}</As>
    ),
    useAmbientVideo: () => ({ videoRef: { current: null }, enabled: false, playing: false, onPlaying: () => {} }),
  };
});

import Hero from "@/components/sections/about/hero";
import WhoWeAre from "@/components/sections/about/who-we-are";
import Accountability from "@/components/sections/about/accountability";
import Scale from "@/components/sections/about/scale";
import Credentials from "@/components/sections/about/credentials";
import Vision from "@/components/sections/about/vision";
import Capability from "@/components/sections/about/capability";
import Leadership from "@/components/sections/about/leadership";
import Cta from "@/components/sections/about/cta";
import { EMPTY_ABOUT_PAGE } from "@/lib/about-page";

afterEach(cleanup);
const EMPTY = EMPTY_ABOUT_PAGE;
const img = (src: string, alt = "") => ({ src, alt });

describe("About › Hero", () => {
  it("renders CMS copy, video and poster", () => {
    const { container } = render(
      <Hero data={{ eyebrow: "Eyebrow", title: "Title", description: "Desc", poster: img("https://cms/p.jpg"), video: { src: "https://cms/v.webm", type: "video/webm" } }} />,
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Title");
    expect(screen.getByText("Eyebrow")).toBeTruthy();
    expect(screen.getByText("Desc")).toBeTruthy();
    expect(screen.getByTestId("about-hero-poster").getAttribute("src")).toBe("https://cms/p.jpg");
    const source = container.querySelector("video source");
    expect(source?.getAttribute("src")).toBe("https://cms/v.webm");
    expect(source?.getAttribute("type")).toBe("video/webm");
  });

  it("keeps the frame, glow, skyline and overlay but omits every empty element", () => {
    render(<Hero data={EMPTY.hero} />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByTestId("about-hero-video")).toBeNull();
    expect(screen.queryByTestId("about-hero-poster")).toBeNull();
    for (const id of ["about-hero-glow", "about-hero-skyline", "about-hero-overlay"]) expect(screen.getByTestId(id)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/Infoline|Omantel|2004/); // nothing static stands in
  });

  it("a poster without a video is the still", () => {
    render(<Hero data={{ ...EMPTY.hero, poster: img("https://cms/p.jpg") }} />);
    expect(screen.getByTestId("about-hero-poster")).toBeTruthy();
    expect(screen.queryByTestId("about-hero-video")).toBeNull();
  });
});

describe("About › Who we are", () => {
  it("renders heading, every paragraph and the photo across the three windows; highlights stay out", () => {
    const { container } = render(
      <WhoWeAre data={{ heading: "Who", paragraphs: ["One", "Two"], highlights: ["Highlight"], image: img("https://cms/w.jpg") }} />,
    );
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Who");
    expect(screen.getByText("One")).toBeTruthy();
    expect(screen.getByText("Two")).toBeTruthy();
    expect(screen.getByText("[whoWeAre.eyebrow]")).toBeTruthy();
    expect([...container.querySelectorAll("img")].map((i) => i.getAttribute("src"))).toEqual(Array(3).fill("https://cms/w.jpg"));
    expect(document.body.textContent).not.toContain("Highlight");
  });
  it("renders only the fixed label when empty", () => {
    const { container } = render(<WhoWeAre data={EMPTY.whoWeAre} />);
    expect(container.querySelector("h2, p, img")).toBeNull();
    expect(screen.getByText("[whoWeAre.eyebrow]")).toBeTruthy();
  });
});

describe("About › Accountability", () => {
  it("renders heading, intro and one pill per item title", () => {
    const { container } = render(
      <Accountability data={{ heading: "H", intro: "Intro", items: [{ title: "One", description: "hidden" }, { title: "Two", description: null }] }} />,
    );
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("H");
    expect(screen.getByText("Intro")).toBeTruthy();
    expect([...container.querySelectorAll("ul > li")].map((li) => li.textContent)).toEqual(["One", "Two"]);
    expect(document.body.textContent).not.toContain("hidden");
  });
  it("omits the pills, heading and intro when empty but keeps the ring field", () => {
    const { container } = render(<Accountability data={EMPTY.accountability} />);
    expect(container.querySelector("ul, h2, p")).toBeNull();
    expect(container.querySelector("img")).toBeTruthy();
  });
});

describe("About › Scale and Capability", () => {
  it("Scale renders heading, description and figures", () => {
    const { container } = render(
      <Scale data={{ heading: "H", description: "D", items: [{ value: "68", label: "Clients" }, { value: "6M", label: "Transactions" }] }} />,
    );
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("H");
    expect(screen.getByText("D")).toBeTruthy();
    expect([...container.querySelectorAll("dt")].map((e) => e.textContent)).toEqual(["Clients", "Transactions"]);
    expect([...container.querySelectorAll("dd")].map((e) => e.textContent)).toEqual(["68", "6M"]);
  });
  it("Capability renders the figure (title) over its caption (description)", () => {
    const { container } = render(<Capability data={{ heading: "H", intro: "I", items: [{ value: "80%+", label: "Omanisation" }] }} />);
    expect(container.querySelector("dd")?.textContent).toBe("80%+");
    expect(container.querySelector("dt")?.textContent).toBe("Omanisation");
    expect(screen.getByText("I")).toBeTruthy();
  });
  it("Capability keeps its frame and drops empty content", () => {
    const { container } = render(<Capability data={EMPTY.capability} />);
    expect(container.querySelector("section")).toBeTruthy();
    expect(container.querySelector("h2, p, dl")).toBeNull();
  });
  // Scale has no fallback (figures await approval): with no content the band is
  // omitted instead of an empty dark section (owner direction 2026-12-01).
  it("Scale is omitted when it has no content", () => {
    const { container } = render(<Scale data={EMPTY.scale} />);
    expect(container.innerHTML).toBe("");
  });
});

describe("About › Credentials", () => {
  it("renders the CMS badge artwork and skips a credential with no logo", () => {
    const { container } = render(
      <Credentials
        data={{
          heading: "H",
          description: "D",
          items: [
            { title: "ISO", issuer: "BSI", description: null, logo: img("https://cms/iso.svg", "ISO 9001") },
            { title: "No logo", issuer: "X", description: null, logo: null },
            { title: "Bare", issuer: "Y", description: null, logo: img("https://cms/b.svg") },
          ],
        }}
      />,
    );
    const imgs = [...container.querySelectorAll("img")];
    expect(imgs.map((i) => [i.getAttribute("src"), i.getAttribute("alt")])).toEqual([
      ["https://cms/iso.svg", "ISO 9001"],
      ["https://cms/b.svg", "Bare — Y"], // alt falls back to title + issuer
    ]);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("H");
  });
  it("renders nothing but the label when empty", () => {
    const { container } = render(<Credentials data={EMPTY.credentials} />);
    expect(container.querySelector("img, h2, p")).toBeNull();
  });
});

describe("About › Vision", () => {
  it("renders heading, statement and pillar paragraphs as text", () => {
    const { container } = render(
      <Vision
        data={{
          heading: "Vision statement",
          statement: "First <b>paragraph</b>",
          pillars: [{ title: "Our mission", description: "we do it" }, { title: "Values:", description: "care" }, { title: "Solo", description: null }],
        }}
      />,
    );
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Vision statement");
    const ps = [...container.querySelectorAll("section p")];
    expect(ps.map((p) => p.textContent)).toEqual(["First <b>paragraph</b>", "Our mission: we do it", "Values: care", "Solo"]);
    expect(container.querySelector("p b")).toBeNull(); // CMS text is never parsed as HTML
    expect(ps[1].querySelector("span")?.textContent).toBe("Our mission:");
  });
  it("keeps the composition (capsule, photo, crosses) when empty", () => {
    const { container } = render(<Vision data={EMPTY.vision} />);
    expect(container.querySelector("h2, p")).toBeNull();
    for (const id of ["about-vision-pattern", "about-vision-capsule", "about-vision-photo", "about-vision-overlay"]) {
      expect(screen.getByTestId(id)).toBeTruthy();
    }
    // About AFTER Group 15 (636:23307) has two crosses (636:23312 / 636:23315).
    expect(screen.getAllByTestId("about-vision-cross")).toHaveLength(2);
  });
});

describe("About › Leadership", () => {
  const members = [
    { name: "Ann", role: "CEO", bio: [{ type: "paragraph" as const, text: "hidden bio" }], photo: img("https://cms/a.jpg", "Ann portrait") },
    { name: "Bob", role: null, bio: null, photo: null },
  ];
  it("renders each member's portrait, name and role in one box; bio stays out", () => {
    const { container } = render(<Leadership data={{ heading: "H", intro: "I", members }} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("H");
    expect(screen.getByText("Ann")).toBeTruthy();
    expect(screen.getByText("CEO")).toBeTruthy();
    expect(screen.getByAltText("Ann portrait").getAttribute("src")).toBe("https://cms/a.jpg");
    expect(container.querySelectorAll("img")).toHaveLength(1); // Bob has no photo: the disc and ring stay
    expect(container.querySelectorAll("svg rect")).toHaveLength(1);
    expect(document.body.textContent).not.toContain("hidden bio");
    expect(within(container).queryByText("[leadership.boardLabel]")).toBeNull();
  });
  it("omits the member box (but not the header) when there are no members", () => {
    const { container } = render(<Leadership data={{ ...EMPTY.leadership, heading: "H" }} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("H");
    expect(container.querySelector("svg")).toBeNull();
  });
});

describe("About › Leadership (Figma groups, Preview fallback)", () => {
  const m = (name: string, role: string) => ({ name, role, bio: null, photo: img(`/p/${name}.webp`, name), composed: true });
  const data = {
    heading: "Leadership",
    intro: "I",
    members: [],
    groups: [
      { key: "board" as const, label: "Board of Directors", members: [m("A", "Chairman"), m("B", "Board Member")] },
      { key: "executive" as const, label: "Executive Leadership", lead: m("C", "Chief Executive Officer"), members: [m("D", "Finance Director")] },
    ],
  };
  it("renders both labelled boxes, the CEO row and every portrait exactly once, as composed Figma images", () => {
    const { container } = render(<Leadership data={data} />);
    expect(screen.getByText("Board of Directors")).toBeTruthy();
    expect(screen.getByText("Executive Leadership")).toBeTruthy();
    for (const n of ["A", "B", "C", "D"]) expect(screen.getAllByText(n)).toHaveLength(1);
    const imgs = [...container.querySelectorAll("img")];
    expect(imgs).toHaveLength(4);
    expect(imgs.every((i) => i.getAttribute("width") === "157" && i.getAttribute("height") === "172")).toBe(true);
    expect(container.querySelectorAll("svg rect")).toHaveLength(2); // two dashed boxes, no re-drawn discs
  });
  it("CMS members keep the single flat box and no group labels", () => {
    const { container } = render(<Leadership data={{ ...data, members: [{ name: "Ann", role: "CEO", bio: null, photo: null }], groups: undefined }} />);
    expect(screen.queryByText("Board of Directors")).toBeNull();
    expect(container.querySelectorAll("svg rect")).toHaveLength(1); // one flat dashed box
  });
});

describe("About › Leadership (CMS groups)", () => {
  const m = (name: string) => ({ name, role: "Role", bio: null, photo: null });
  const groups = [
    { key: "board" as const, members: [m("A")] },
    { key: "executive" as const, members: [m("B")] },
  ];
  it("uses the locale labels, and leaves no lead spacing without a ceo", () => {
    const { container } = render(<Leadership data={{ heading: "H", intro: null, members: [], groups }} />);
    expect(screen.getByText("[leadership.boardLabel]")).toBeTruthy();
    expect(screen.getByText("[leadership.executiveLabel]")).toBeTruthy();
    for (const row of container.querySelectorAll("[data-leadership-row]")) expect(row.className).not.toContain("mt-10");
  });
  it("keeps the spacing below a ceo, and spaces an executive box that comes first like a first box", () => {
    const { container } = render(
      <Leadership data={{ heading: "H", intro: null, members: [], groups: [{ key: "executive", lead: m("C"), members: [m("B")] }] }} />,
    );
    expect(container.querySelector("[data-leadership-row]")?.className).toContain("mt-10 lg:mt-20");
    expect(container.querySelector("svg")?.parentElement?.className).toContain("mt-16");
  });
  it("renders nothing when the section is hidden", () => {
    const { container } = render(<Leadership data={{ heading: null, intro: null, members: [], hidden: true }} />);
    expect(container.innerHTML).toBe("");
  });
});

describe("About › closing CTA", () => {
  it("renders heading, description and both buttons with their targets", () => {
    render(
      <Cta
        data={{
          heading: "Heading",
          description: "Desc",
          primary: { label: "Talk", href: "/contact" },
          secondary: { label: "Docs", href: "https://example.com/d" },
        }}
      />,
    );
    expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("Heading");
    expect(screen.getByText("Desc")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Talk" }).getAttribute("href")).toBe("/contact");
    expect(screen.getByRole("link", { name: "Docs" }).getAttribute("href")).toBe("https://example.com/d");
  });
  it("renders just the button the CMS completed", () => {
    render(<Cta data={{ heading: null, description: null, primary: null, secondary: { label: "Only", href: "/x" } }} />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.queryByRole("heading")).toBeNull();
  });
  it("keeps the band and its footage when empty", () => {
    const { container } = render(<Cta data={EMPTY.closingCta} />);
    expect(screen.getByTestId("band-backdrop")).toBeTruthy();
    expect(container.querySelector("h3, p, a")).toBeNull();
  });
});
