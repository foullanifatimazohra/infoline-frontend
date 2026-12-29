// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const params = vi.hoisted(() => ({ value: "" }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(params.value) }));

import { RouteProvider, useRouteSelection } from "@/components/sections/contact/route-context";

const scrolled = vi.fn();

function Probe() {
  const { route, setRoute } = useRouteSelection();
  return <button onClick={() => setRoute("careers")}>{route}</button>;
}
const tree = () => (
  <RouteProvider initialRoute="service">
    <Probe />
    <section id="enquiry" />
  </RouteProvider>
);
const shown = () => screen.getByRole("button").textContent;
const frame = () => act(async () => void (await new Promise((r) => requestAnimationFrame(r))));

beforeEach(() => {
  params.value = "";
  scrolled.mockClear();
  Element.prototype.scrollIntoView = scrolled;
  window.history.replaceState(null, "", "/en/contact");
});
afterEach(cleanup);

describe("Contact ?route= selection", () => {
  it("does not move a visitor who opens Contact without a route", async () => {
    render(tree());
    await frame();
    expect(shown()).toBe("service");
    expect(scrolled).not.toHaveBeenCalled();
  });

  it("follows a link that changes ?route= while already on Contact, and scrolls to the form", async () => {
    const view = render(tree());
    params.value = "route=vendor";
    view.rerender(tree());
    expect(shown()).toBe("vendor");
    await frame();
    expect(scrolled).toHaveBeenCalledTimes(1);
  });

  it("ignores an unknown route", async () => {
    const view = render(tree());
    params.value = "route=bogus";
    view.rerender(tree());
    await frame();
    expect(shown()).toBe("service");
    expect(scrolled).not.toHaveBeenCalled();
  });

  it("a card choice is written to the URL without scrolling, so the same link works again", async () => {
    params.value = "route=vendor";
    const view = render(tree());
    await frame();
    scrolled.mockClear();
    fireEvent.click(screen.getByRole("button"));
    expect(window.location.search).toBe("?route=careers");
    params.value = "route=careers";
    view.rerender(tree());
    await frame();
    expect(shown()).toBe("careers");
    expect(scrolled).not.toHaveBeenCalled();

    params.value = "route=vendor";
    view.rerender(tree());
    await frame();
    expect(shown()).toBe("vendor");
    expect(scrolled).toHaveBeenCalledTimes(1);
  });
});
