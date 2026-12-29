export type RouteId = "service" | "project" | "vendor" | "careers";

const ROUTE_IDS: readonly RouteId[] = ["service", "project", "vendor", "careers"];

/** The `?route=` value of the Contact page, or null when absent or unknown. */
export function parseRoute(value: string | string[] | null | undefined): RouteId | null {
  return ROUTE_IDS.find((id) => id === value) ?? null;
}
