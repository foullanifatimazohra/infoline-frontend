// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import Leadership from "@/components/sections/about/leadership";
import type { AboutMember } from "@/lib/about-page";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: { name?: string }) => (values?.name ? `[${key}] ${values.name}` : `[${key}]`),
}));
vi.mock("next/image", () => ({
  default: ({ src, alt, ...rest }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} {...rest} />
  ),
}));
vi.mock("@/components/sections/home-1/shared", () => ({
  Eyebrow: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/components/ui/motion", () => {
  const Box = ({ children, className }: { children?: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  );
  return { Stagger: Box, StaggerItem: Box, MaskText: () => <h2 /> };
});

// jsdom has no modal dialog: open, close and the close event are all the component needs.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});
afterEach(cleanup);

// Fictional people only.
const person = (over: Partial<AboutMember> = {}): AboutMember => ({
  name: "Test Person",
  role: "Sample Title",
  bio: [
    { type: "paragraph", text: "First sample paragraph." },
    { type: "list", items: ["Point one", "Point two"] },
    { type: "paragraph", text: "<img src=x onerror=alert(1)>" },
  ],
  photo: null,
  ...over,
});
const show = (...members: AboutMember[]) => render(<Leadership data={{ heading: "H", intro: null, members }} />);
const trigger = (name = "Test Person") => screen.getByRole("button", { name: `[leadership.viewBiographyOf] ${name}` });

describe("Leadership biography", () => {
  it("offers one button only to members with a biography", () => {
    show(person(), person({ name: "No Bio", bio: null }), person({ name: "Empty Bio", bio: [] }));
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(trigger().textContent).toBe("[leadership.viewBiography]");
    expect(trigger().getAttribute("aria-haspopup")).toBe("dialog");
    expect(document.querySelector("dialog")).toBeNull(); // mounted only while open
  });

  it("opens a named, described dialog with paragraphs and lists as text, focus on Close", () => {
    show(person());
    fireEvent.click(trigger());
    const dialog = screen.getByRole("dialog");
    expect(document.getElementById(dialog.getAttribute("aria-labelledby")!)?.textContent).toBe("Test Person");
    expect(document.getElementById(dialog.getAttribute("aria-describedby")!)?.textContent).toBe("Sample Title");
    expect(document.activeElement).toBe(within(dialog).getByRole("button", { name: "[leadership.close]" }));
    const body = within(dialog).getByRole("region", { name: "[leadership.biography]" });
    expect([...body.children].map((c) => c.tagName)).toEqual(["P", "UL", "P"]);
    expect(within(body).getAllByRole("listitem").map((i) => i.textContent)).toEqual(["Point one", "Point two"]);
    expect(body.querySelector("img")).toBeNull(); // markup-like text stays text
  });

  it("keeps Tab between Close and the text", () => {
    show(person());
    fireEvent.click(trigger());
    const dialog = screen.getByRole("dialog");
    const close = document.activeElement;
    fireEvent.keyDown(dialog, { key: "Tab" });
    expect(document.activeElement).toBe(within(dialog).getByRole("region"));
    fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(close);
  });

  it("closes, unmounts and returns focus to its own trigger", () => {
    show(person(), person({ name: "Second Person", role: null }));
    fireEvent.click(trigger("Second Person"));
    const dialog = screen.getByRole("dialog");
    expect(dialog.getAttribute("aria-describedby")).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "[leadership.close]" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(trigger("Second Person"));
  });

  it("closes on a press and release on the backdrop, not inside the box", () => {
    show(person());
    fireEvent.click(trigger());
    const dialog = screen.getByRole("dialog");
    dialog.getBoundingClientRect = () => ({ left: 100, right: 500, top: 100, bottom: 500 }) as DOMRect;
    for (const at of [{ clientX: 200, clientY: 200 }, { clientX: 20, clientY: 20 }]) {
      fireEvent.pointerDown(dialog, at);
      fireEvent.click(dialog, at);
      expect(screen.queryByRole("dialog") === null).toBe(at.clientX === 20);
    }
  });
});

describe("Leadership portraits", () => {
  const photo = { src: "https://cms.example.test/p.png", alt: "Portrait" };
  it("crops a CMS photo to the disc unless it is a verified cut-out", () => {
    const { container } = show(person({ bio: null, photo }));
    expect(container.querySelector("img")?.className).toContain("object-cover");
    cleanup();
    const cut = show(person({ bio: null, photo, cutout: true })).container.querySelector("img")!;
    expect(cut.className).not.toContain("object-cover");
    expect(cut.parentElement?.className).toContain("rounded-b-[50%_42.7515%]");
  });

  it("leaves composed artwork as it is", () => {
    const { container } = show(person({ bio: null, photo, composed: true, cutout: true }));
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(container.querySelector("img")?.getAttribute("width")).toBe("157");
    expect(container.querySelector("span.rounded-full")).toBeNull();
  });
});

describe("Leadership groups", () => {
  it("leaves no empty row under a CEO who is alone in the box", () => {
    const groups = [{ key: "executive" as const, lead: person(), members: [] }];
    const { container } = render(<Leadership data={{ heading: "H", intro: null, members: [], groups }} />);
    expect(container.querySelector("[data-leadership-row]")).toBeNull();
    expect(trigger()).toBeTruthy();
  });
});
