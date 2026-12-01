import type { QueryClient } from "@tanstack/react-query";
import {
  WpConfigError,
  isWpRequestError,
  type WpFailureKind,
} from "@/lib/wp/client";
import { prefetchCareers } from "@/lib/wp/server";
import type { WpLocale } from "@/lib/wp/api";
import type { Career } from "@/lib/wp/types";

/**
 * Server-side loader for the Careers vacancies table. Goes through the shared
 * `prefetchCareers` helper (locale-keyed query cache, Next data cache with the
 * site-wide revalidate window).
 *
 * Three outcomes, never mixed:
 * - `cms`    the CMS answered with at least one vacancy of the requested language
 * - `empty`  the CMS answered and has none (a valid, successful answer)
 * - `error`  the CMS could not answer; says nothing about whether roles exist
 *
 * There is no static fallback: vacancy data lives only in WordPress.
 */

export type Vacancy = {
  id: number;
  title: string;
  /** Null when the CMS field is empty: the UI omits it instead of inventing one. */
  discipline: string | null;
  location: string | null;
  jobType: string | null;
  /** External recruitment portal link from the CMS; null renders the safe unavailable state. */
  portalUrl: string | null;
  portalLabel: string | null;
};

export type VacanciesResult =
  | { status: "cms"; roles: Vacancy[] }
  | { status: "empty" }
  | {
      status: "error";
      failure: { kind: WpFailureKind | "config"; status?: number };
    };

/** Drops unusable rows (no title) and duplicates (same record or URL), keeping CMS order. */
export function toVacancies(careers: Career[]): Vacancy[] {
  const seen = new Set<string>();
  const roles: Vacancy[] = [];
  for (const c of careers) {
    const title = c.title.trim();
    const key = c.databaseId ? `id:${c.databaseId}` : `uri:${c.uri}`;
    if (!title || seen.has(key) || seen.has(`uri:${c.uri}`)) continue;
    seen.add(key);
    seen.add(`uri:${c.uri}`);
    roles.push({
      id: c.databaseId,
      title,
      discipline: c.discipline,
      location: c.location,
      jobType: c.jobType,
      portalUrl: c.portalUrl,
      portalLabel: c.portalLabel,
    });
  }
  return roles;
}

export async function loadVacancies(
  queryClient: QueryClient,
  locale: WpLocale,
  prefetch: typeof prefetchCareers = prefetchCareers,
): Promise<VacanciesResult> {
  try {
    const roles = toVacancies(await prefetch(queryClient, locale));
    return roles.length > 0 ? { status: "cms", roles } : { status: "empty" };
  } catch (error) {
    const failure = isWpRequestError(error)
      ? {
          kind: error.kind,
          ...(error.status === undefined ? {} : { status: error.status }),
        }
      : error instanceof WpConfigError
        ? { kind: "config" as const }
        : null;
    if (!failure) throw error;
    console.error(
      `[careers] CMS unavailable (${failure.kind}${"status" in failure ? ` ${failure.status}` : ""})`,
    );
    return { status: "error", failure };
  }
}
