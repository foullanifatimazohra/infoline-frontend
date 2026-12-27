// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Solutions and Industries sections that became CMS-managed in Slice 14. The locale
 * strings are mocked as `[key]`, so any static editorial copy that survived would show
 * up as a `[hero.titleLead]`-style token.
 */
vi.mock("next-intl", () => ({
  useTranslations: () => Object.assign((key: string) => `[${key}]`, { raw: (key: string) => `[${key}]` }),
  useLocale: () => "en",
}));
vi.mock("next/image", () => ({
  default: ({ src, alt, sizes }: { src: string; alt: string; sizes?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} sizes={sizes} />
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
  PillButton: ({ href, children }: { href: string; children: React.ReactNode }) => <a data-pill href={href}>{children}</a>,
}));
vi.mock("@/components/ui/button", () => ({
  default: ({ href, children, disabled }: { href?: string; children: React.ReactNode; disabled?: boolean }) =>
    href ? (
      <a data-button href={href}>
        {children}
      </a>
    ) : (
      <button data-button disabled={disabled}>
        {children}
      </button>
    ),
}));
vi.mock("@/components/sections/industries/hero-video", () => ({ default: () => null }));
vi.mock("@/components/ui/background", () => ({ MainBackground: () => null }));
vi.mock("@/components/sections/solutions/partner-cta-video", () => ({ default: () => <div data-testid="partner-video" /> }));
vi.mock("@/components/ui/cms-icon", () => ({
  default: ({ src }: { src: string }) => <span data-testid="cms-icon" data-src={src} />,
}));
vi.mock("@/hooks/use-media-query", () => ({ useMediaQuery: () => false }));
vi.mock("framer-motion", () => {
  const passthrough = ({ children, className, ...rest }: { children?: React.ReactNode; className?: string; id?: string }) => (
    <div className={className} id={rest.id}>
      {children}
    </div>
  );
  return {
    motion: new Proxy({}, { get: () => passthrough }),
    AnimatePresence: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
    useReducedMotion: () => true,
    useScroll: () => ({ scrollYProgress: {} }),
    useTransform: () => 0,
  };
});
vi.mock("@/components/ui/motion", () => {
  const Box = ({ children, className, as: As = "div" }: { children?: React.ReactNode; className?: string; as?: React.ElementType }) => (
    <As className={className}>{children}</As>
  );
  return {
    Stagger: Box,
    StaggerItem: Box,
    Reveal: Box,
    MaskText: ({ as: As = "h2", segments, className }: { as?: React.ElementType; segments: { text: string; className?: string }[]; className?: string }) => (
      <As className={className}>
        {segments.map((s) => (
          <span key={s.text} data-segment className={s.className}>
            {s.text}
          </span>
        ))}
      </As>
    ),
  };
});

import SolutionsHero from "@/components/sections/solutions/hero";
import Catalogue from "@/components/sections/solutions/catalogue";
import PartnerCta from "@/components/sections/solutions/partner-cta";
import SolutionsFaq from "@/components/sections/solutions/faq";
import IndustriesHero from "@/components/sections/industries/hero";
import Differ from "@/components/sections/industries/differ";
import IndustriesFaq from "@/components/sections/industries/faq";
import Sectors from "@/components/sections/industries/sectors";
import IndustryCards from "@/components/sections/home-1/industry-cards";
import { getSolutionsPageData, type SolutionService, type SolutionsHero as Hero } from "@/lib/solutions";
import type { getHubs, getSolutions } from "@/lib/wp/api";
import type { Solution } from "@/lib/wp/types";
import type { SectorCard } from "@/lib/industries";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(cleanup);

/** No `[key]` token may leak from a CMS-managed field. */
const noStaticTokens = (container: HTMLElement, forbidden: string[]) => {
  for (const key of forbidden) expect(container.textContent).not.toContain(`[${key}]`);
};

const service = (over: Partial<SolutionService> = {}): SolutionService => ({
  id: "cx-operations",
  number: "01",
  title: "CX Operations",
  family: null,
  headline: null,
  summary: null,
  body: [],
  tags: [],
  icon: null,
  image: null,
  cta: null,
  ...over,
});
const link = (label: string, href: string) => ({ label, href });
const EMPTY_HERO: Hero = { titleLead: null, titleAccent: null, description: null, primary: null, secondary: null };

describe("Solutions hero (hub hero group)", () => {
  it("renders the CMS headline as lead + accent segments, the paragraph and both buttons", () => {
    const { container } = render(
      <SolutionsHero
        hero={{ titleLead: "Lead", titleAccent: "Accent", description: "Paragraph", primary: link("Talk", "/contact"), secondary: link("Catalogue", "#catalogue") }}
        services={[service()]}
        managedNumber="02"
      />,
    );
    const h1 = container.querySelector("h1")!;
    expect([...h1.querySelectorAll("[data-segment]")].map((s) => s.textContent)).toEqual(["Lead", "Accent"]);
    expect(h1.querySelectorAll("[data-segment]")[1].className).toContain("text-brandblue-500");
    expect(screen.getByText("Paragraph")).toBeTruthy();
    expect([...container.querySelectorAll("a[data-pill]")].map((a) => a.getAttribute("href"))).toEqual(["/contact", "#catalogue"]);
    noStaticTokens(container, ["hero.titleLead", "hero.titleAccent", "hero.description", "hero.primaryCta.label", "hero.secondaryCta.label"]);
  });

  it("an empty hub hero shows no headline, paragraph or buttons, and never the old static copy", () => {
    const { container } = render(<SolutionsHero hero={EMPTY_HERO} services={[service()]} managedNumber="02" />);
    expect(container.querySelector("h1")).toBeNull();
    expect(container.querySelectorAll("a[data-pill]")).toHaveLength(0);
    noStaticTokens(container, ["hero.titleLead", "hero.titleAccent", "hero.description", "hero.primaryCta.label", "hero.secondaryCta.label"]);
    // The index still lists the CMS services.
    expect(screen.getByText("CX Operations")).toBeTruthy();
  });

  it("lead or accent alone is allowed, and a single button renders alone", () => {
    const { container } = render(
      <SolutionsHero hero={{ ...EMPTY_HERO, titleAccent: "Only accent", secondary: link("Catalogue", "#catalogue") }} services={[]} managedNumber="01" />,
    );
    expect([...container.querySelectorAll("h1 [data-segment]")].map((s) => s.textContent)).toEqual(["Only accent"]);
    expect(container.querySelectorAll("a[data-pill]")).toHaveLength(1);
  });

  it("the static Managed Branch index entry exists only while no CMS record stands for it", () => {
    const withStatic = render(<SolutionsHero hero={EMPTY_HERO} services={[service()]} managedNumber="02" />);
    expect(withStatic.container.querySelector("a[href='/solutions/managed-branch-retail']")).not.toBeNull();
    cleanup();
    const inCms = render(<SolutionsHero hero={EMPTY_HERO} services={[service(), service({ id: "managed-branch-retail", number: "02", title: "Managed" })]} managedNumber={null} />);
    expect(inCms.container.querySelector("a[href='/solutions/managed-branch-retail']")).toBeNull();
    expect(screen.getByText("Managed")).toBeTruthy();
  });
});

describe("Solutions catalogue (family, headline, summary)", () => {
  const render9 = (extra: Partial<SolutionService> = {}) =>
    render(
      <Catalogue
        status="cms"
        managedNumber={null}
        heading="Heading"
        intro={null}
        services={Array.from({ length: 9 }, (_, i) =>
          service({ id: `s${i + 1}`, number: String(i + 1).padStart(2, "0"), title: `S${i + 1}`, ...(i === 0 ? extra : {}) }),
        )}
      />,
    );

  it("shows the headline and the summary under the title in that order; the rail is single-line (no family subtitle)", () => {
    const { container } = render9({ family: "CX & BPO", headline: "Own the customer", summary: "Summary text" });
    expect(container.querySelector("#cat-btn-s1")!.textContent).toBe("01S1");
    const detail = container.querySelectorAll("h2")[1].parentElement!;
    const texts = [...detail.querySelectorAll("h2, p")].map((n) => n.textContent);
    expect(texts.slice(0, 3)).toEqual(["S1", "Own the customer", "Summary text"]);
  });

  it("without family/headline/summary the card shows only what exists (no placeholder, no static restore)", () => {
    const { container } = render9();
    expect(container.querySelector("#cat-btn-s1")!.textContent).toBe("01S1");
    expect(container.textContent).not.toContain("null");
    expect(container.querySelectorAll("h2")[1].parentElement!.querySelectorAll("p")).toHaveLength(0);
    expect(container.querySelector("hr")).toBeNull();
  });

  it("is dynamic: nine CMS records give nine rail rows and no static Managed Branch row", () => {
    const { container } = render9();
    expect(container.querySelectorAll("button[id^='cat-btn-s']")).toHaveLength(9);
    expect(container.querySelector("a[href='/solutions/managed-branch-retail']")).toBeNull();
    expect(container.querySelectorAll("span[id^='cat-']")).toHaveLength(9);
  });

  it("keeps the static Managed Branch rows (desktop rail and mobile accordion) while the CMS has no record for it", () => {
    const { container } = render(
      <Catalogue status="cms" managedNumber="09" heading={null} intro={null} services={[service()]} />,
    );
    expect(container.querySelectorAll("a[href='/solutions/managed-branch-retail']")).toHaveLength(2);
  });

  it.each([
    ["en", "managed-branch-retail-2", "/en/contact", "Talk to Our Team"],
    ["ar", "managed-branch-retail", "/ar/contact", "تواصل مع فريقنا"],
  ] as const)("SOL-03: %s Managed Branch record with a locale-prefixed CTA URL shows its CMS button", async (locale, slug, url, label) => {
    const record = (title: string, path: string, cta: Solution["cta"]): Solution => ({
      title, uri: `/solutions/${path}/`, icon: null, image: null, pillarLabel: null, family: null, headline: null, summary: null,
      menuOrder: 1, problemStatement: null, services: [], cta,
    });
    const items = [
      ...Array.from({ length: 8 }, (_, i) => record(`S${i + 1}`, `s${i + 1}x`, { label: null, url: null })),
      record("Managed", slug, { label, url }),
    ];
    const data = await getSolutionsPageData(locale, {
      solutions: (async () => ({ items, nextPage: null })) as unknown as typeof getSolutions,
      hubs: (async () => { throw new Error("no hub"); }) as unknown as typeof getHubs,
    });
    expect(data.services.map((s) => s.title)).toEqual([...items.map((i) => i.title)]);
    expect(data.managedNumber).toBeNull();

    window.history.replaceState(null, "", `#cat-${slug}`); // opens the Managed Branch entry
    const { container } = render(<Catalogue status={data.status} services={data.services} managedNumber={data.managedNumber} heading={null} intro={null} />);
    window.history.replaceState(null, "", window.location.pathname);
    const buttons = [...container.querySelectorAll("#catalogue a")].map((a) => [a.textContent, a.getAttribute("href")]);
    expect(buttons.length).toBeGreaterThan(0);
    for (const b of buttons) expect(b).toEqual([label, "/contact"]);
  });

  it.each(["managed-branch-retail", "managed-branch-retail-2"])("SOL-04: only the %s panel links to the standalone detail page, next to its CTA", (id) => {
    const other = service({ cta: link("Discuss", "/contact") });
    const services = [other, service({ id, title: "Managed", cta: link("Talk", "/contact") })];
    const links = (hash: string) => {
      window.history.replaceState(null, "", hash);
      const { container, unmount } = render(<Catalogue status="cms" services={services} managedNumber={null} managedId={id} heading={null} intro={null} />);
      const hrefs = [...container.querySelectorAll("#catalogue a")].map((a) => a.getAttribute("href"));
      unmount();
      window.history.replaceState(null, "", window.location.pathname);
      return hrefs;
    };
    // Desktop card and mobile accordion are both in the DOM.
    expect(links(`#cat-${id}`)).toEqual(["/contact", "/solutions/managed-branch-retail", "/contact", "/solutions/managed-branch-retail"]);
    expect(links(`#cat-${other.id}`)).toEqual(["/contact", "/contact"]);
  });
});

describe("Solutions partner CTA band (hub partnerCta group)", () => {
  it("is omitted without a heading", () => {
    expect(render(<PartnerCta cta={null} />).container.innerHTML).toBe("");
  });

  it("renders heading, description and both buttons from the CMS; no disabled placeholder", () => {
    const { container } = render(
      <PartnerCta cta={{ heading: "Partner", description: "Desc", primary: link("Explore", "/contact"), secondary: link("More", "/about") }} />,
    );
    expect(container.querySelector("h3")!.textContent).toBe("Partner");
    expect([...container.querySelectorAll("a[data-button]")].map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Explore", "/contact"],
      ["More", "/about"],
    ]);
    expect(container.querySelector("button[disabled]")).toBeNull();
    noStaticTokens(container, ["partner.title", "partner.description", "partner.cta.label", "partner.secondaryCta.label"]);
  });

  it("a band with only a heading shows no buttons", () => {
    const { container } = render(<PartnerCta cta={{ heading: "Partner", description: null, primary: null, secondary: null }} />);
    expect(container.querySelectorAll("[data-button]")).toHaveLength(0);
    expect(container.querySelector("p")).toBeNull();
  });
});

describe.each([
  ["Solutions", SolutionsFaq],
  ["Industries", IndustriesFaq],
])("%s FAQ (hub faq group)", (_name, Faq) => {
  it("is omitted without CMS questions", () => {
    expect(render(<Faq faq={null} />).container.innerHTML).toBe("");
  });

  it("renders the CMS heading and questions; the first answer is open", () => {
    const { container } = render(
      <Faq faq={{ heading: "Buyers ask", items: [{ question: "Q1?", answer: "A1" }, { question: "Q2?", answer: "A2" }] }} />,
    );
    expect(container.querySelector("h2")!.textContent).toBe("Buyers ask");
    expect([...container.querySelectorAll("button[aria-expanded]")].map((b) => b.textContent)).toEqual(["Q1?", "Q2?"]);
    expect(screen.getByText("A1")).toBeTruthy();
    expect(screen.queryByText("A2")).toBeNull();
    noStaticTokens(container, ["faq.title", "faq.items"]);
  });

  it("without a heading the section keeps its questions and no title", () => {
    const { container } = render(<Faq faq={{ heading: null, items: [{ question: "Q?", answer: "A" }] }} />);
    expect(container.querySelector("h2")).toBeNull();
    expect(container.querySelectorAll("button[aria-expanded]")).toHaveLength(1);
  });
});

describe("Industries hero (hub lead/accent)", () => {
  it("renders hubHeadingLead + hubHeadingAccent as two segments and the CMS intro", () => {
    const { container } = render(
      <IndustriesHero sectors={[{ id: "a", number: "01", title: "A" }]} intro="Intro" headingLead="Lead" headingAccent="Accent" />,
    );
    expect([...container.querySelectorAll("h1 [data-segment]")].map((s) => s.textContent)).toEqual(["Lead", "Accent"]);
    expect(screen.getByText("Intro")).toBeTruthy();
    noStaticTokens(container, ["hero.titleLead", "hero.titleAccent"]);
  });

  it("with an empty hub there is no headline and no static one", () => {
    const { container } = render(<IndustriesHero sectors={[]} intro={null} headingLead={null} headingAccent={null} />);
    expect(container.querySelector("h1")).toBeNull();
    noStaticTokens(container, ["hero.titleLead", "hero.titleAccent"]);
  });
});

describe("Industries 'How does CX differ' (hub differ group)", () => {
  it("is omitted when the whole group is empty", () => {
    expect(render(<Differ differ={null} />).container.innerHTML).toBe("");
  });

  it("renders heading and description from the CMS but never the items (no approved list slot)", () => {
    const { container } = render(
      <Differ differ={{ heading: "How it differs", description: "Same disciplines.", items: [{ title: "Telecom", description: "Volume" }, { title: "Government", description: "Trust" }] }} />,
    );
    expect(container.querySelector("h2")!.textContent).toBe("How it differs");
    expect(screen.getByText("Same disciplines.")).toBeTruthy();
    // Items are fetched and mapped, but the approved Figma frame has no list: nothing of them reaches the page.
    expect(container.querySelector("ul")).toBeNull();
    expect(container.querySelector("li")).toBeNull();
    expect(container.textContent).not.toContain("Telecom");
    expect(container.textContent).not.toContain("Volume");
    noStaticTokens(container, ["differ.title", "differ.description"]);
  });

  it("items alone do not render an empty panel", () => {
    expect(render(<Differ differ={{ heading: null, description: null, items: [{ title: "Telecom", description: "Volume" }] }} />).container.innerHTML).toBe("");
  });

  it("any single part keeps the frame, the others are simply absent", () => {
    const { container } = render(<Differ differ={{ heading: null, description: "Only text", items: [] }} />);
    expect(container.querySelector("h2")).toBeNull();
    expect(container.querySelector("ul")).toBeNull();
    expect(screen.getByText("Only text")).toBeTruthy();
    expect(container.querySelector("[data-eyebrow]")).not.toBeNull(); // the locale eyebrow label stays
  });
});

describe("Industries sector card headline", () => {
  const sector = (over: Partial<SectorCard> = {}): SectorCard => ({
    id: "telecom",
    number: "01",
    title: "Telecom",
    headline: null,
    icon: null,
    summary: null,
    tags: [],
    image: null,
    cta: null,
    ...over,
  });

  it("shows the CMS headline between the title and the summary", () => {
    const { container } = render(<Sectors status="cms" heading="Sectors" sectors={[sector({ headline: "Built for volume", summary: "Summary" })]} />);
    const card = container.querySelector("article")!;
    expect([...card.querySelectorAll("h3, p")].map((n) => n.textContent).filter((t) => t !== "[sectors.summaryLabel]")).toEqual(["Telecom", "Built for volume", "Summary"]);
  });

  it("alternates the photo side (01 right, 02 left, ...) and sizes the photo for the cropped 378x458 box (VIS-14 / VIS-15)", () => {
    const six = Array.from({ length: 6 }, (_, i) =>
      sector({ id: `s${i + 1}`, number: `0${i + 1}`, title: `Sector ${i + 1}`, image: { src: `/p${i + 1}.webp`, alt: "" } }),
    );
    const { container } = render(<Sectors status="cms" heading={null} sectors={six} />);
    const cards = [...container.querySelectorAll("article")];
    expect(cards).toHaveLength(6);
    cards.forEach((card, i) => {
      const grid = card.querySelector("div.grid")!;
      expect(grid.className).toContain(i % 2 === 0 ? "lg:grid-cols-[1fr_416px]" : "lg:grid-cols-[416px_1fr]");
      const photo = card.querySelector("img")!;
      expect(photo.getAttribute("sizes")).toBe("(min-width: 1024px) 814px, 130vw");
    });
  });

  it("omits the headline line when the CMS has none (no static headline, no proofPoint)", () => {
    const { container } = render(<Sectors status="cms" heading={null} sectors={[sector({ summary: "Summary" })]} />);
    const card = container.querySelector("article")!;
    expect(card.querySelectorAll("p")).toHaveLength(2); // summary label + summary
    expect(card.textContent).not.toContain("null");
  });

  it("is dynamic: nine records give nine anchored cards in the served order", () => {
    const sectors = Array.from({ length: 9 }, (_, i) => sector({ id: `s${i}`, number: String(i + 1).padStart(2, "0"), title: `T${i}` }));
    const { container } = render(<Sectors status="cms" heading={null} sectors={sectors} />);
    expect([...container.querySelectorAll("article")].map((a) => a.id)).toEqual(sectors.map((s) => `sec-${s.id}`));
  });
});

describe("Home industry rail icon (sectorIcon)", () => {
  it("renders the CMS icon as a colour mask; no bundled sector icon is ever used", () => {
    const { container } = render(
      <IndustryCards
        exploreLabel="Explore"
        items={[{ id: "government", title: "Government", description: null, image: null, icon: "https://cms.infoline.om/i.png", href: "/industries#sec-government" }]}
      />,
    );
    expect(container.querySelector("[data-testid='cms-icon']")?.getAttribute("data-src")).toBe("https://cms.infoline.om/i.png");
    expect(container.innerHTML).not.toContain("/assets/home-1/industries");
  });

  it("falls back to the neutral glyph (the white dot stays) when the CMS has no icon, whatever the slug says", () => {
    const { container } = render(
      <IndustryCards exploreLabel="Explore" items={[{ id: "government", title: "Government", description: null, image: null, icon: null, href: "/industries#sec-government" }]} />,
    );
    expect(container.querySelector("[data-testid='cms-icon']")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
    expect(container.querySelector("span.rounded-full.bg-white")).not.toBeNull();
    expect(container.innerHTML).not.toContain("/assets/home-1/industries");
  });
});
