"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { parseRoute, type RouteId } from "@/lib/contact-route";

export type { RouteId };

type RouteContextValue = {
  route: RouteId;
  setRoute: (r: RouteId) => void;
};

/**
 * Shared selection state between the route cards and the adaptive form below
 * them. `?route=` in the URL drives it: a menu or button link selects its form
 * and brings the visitor to it, also when they are already on this page.
 * Choosing a card writes the same parameter back, so the URL always names the
 * open form and following the same link again is a real change.
 */
const RouteContext = createContext<RouteContextValue | null>(null);

export function RouteProvider({
  children,
  initialRoute = "service",
}: {
  children: ReactNode;
  initialRoute?: RouteId;
}) {
  const urlRoute = parseRoute(useSearchParams()?.get("route"));
  const [route, setRouteState] = useState<RouteId>(initialRoute);
  const [seenUrlRoute, setSeenUrlRoute] = useState(urlRoute);
  const chosenHere = useRef<RouteId | null>(null);

  // Adjusted while rendering (not in an effect), so the old form never paints.
  if (urlRoute !== seenUrlRoute) {
    setSeenUrlRoute(urlRoute);
    if (urlRoute) setRouteState(urlRoute);
  }

  useEffect(() => {
    const fromCard = chosenHere.current === urlRoute;
    chosenHere.current = null;
    if (!urlRoute || fromCard) return;
    // After the router's own scroll-to-top for the navigation.
    const frame = requestAnimationFrame(() => document.getElementById("enquiry")?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [urlRoute]);

  const setRoute = useCallback((next: RouteId) => {
    setRouteState(next);
    const url = new URL(window.location.href);
    if (url.searchParams.get("route") === next) return;
    chosenHere.current = next;
    url.searchParams.set("route", next);
    window.history.replaceState(null, "", url);
  }, []);

  return (
    <RouteContext.Provider value={{ route, setRoute }}>
      {children}
    </RouteContext.Provider>
  );
}

export function useRouteSelection(): RouteContextValue {
  const ctx = useContext(RouteContext);
  if (!ctx) throw new Error("useRouteSelection must be used inside RouteProvider");
  return ctx;
}
