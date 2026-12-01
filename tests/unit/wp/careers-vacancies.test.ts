import { QueryClient, dehydrate } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadVacancies, toVacancies } from "@/lib/careers-vacancies";
import { wpKeys } from "@/lib/wp/keys";
import type { Career } from "@/lib/wp/types";
import { startCmsStub } from "../../support/cms-stub/harness";

const stub = startCmsStub();
const load = (locale: "en" | "ar" = "en") => {
  const qc = new QueryClient();
  return loadVacancies(qc, locale).then((result) => ({ result, qc }));
};

afterEach(() => vi.restoreAllMocks());

const career = (over: Partial<Career> & { databaseId: number }): Career => ({
  title: `Role ${over.databaseId}`,
  uri: `/careers/role-${over.databaseId}/`,
  slug: `role-${over.databaseId}`,
  location: "Muscat, Oman",
  discipline: "Operations",
  jobType: "Full Time",
  portalLabel: "Apply",
  portalUrl: "https://careers.example.org/",
  ...over,
});

describe("toVacancies", () => {
  it("maps English records in CMS order without inventing fields", () => {
    expect(toVacancies([career({ databaseId: 2 }), career({ databaseId: 1, discipline: null })])).toEqual([
      { id: 2, title: "Role 2", discipline: "Operations", location: "Muscat, Oman", jobType: "Full Time", portalUrl: "https://careers.example.org/", portalLabel: "Apply" },
      { id: 1, title: "Role 1", discipline: null, location: "Muscat, Oman", jobType: "Full Time", portalUrl: "https://careers.example.org/", portalLabel: "Apply" },
    ]);
  });

  it("keeps Arabic records whose discipline and location are null (live CMS shape)", () => {
    const [role] = toVacancies([
      career({ databaseId: 9649, title: "استشاري حلول رقمية", uri: "/ar/careers/x/", discipline: null, location: null }),
    ]);
    expect(role).toMatchObject({ title: "استشاري حلول رقمية", discipline: null, location: null, jobType: "Full Time" });
  });

  it("drops duplicates (same id or URL) and rows without a title", () => {
    const rows = [
      career({ databaseId: 1 }),
      career({ databaseId: 1 }),
      career({ databaseId: 2, uri: "/careers/role-1/" }),
      career({ databaseId: 3, title: "  " }),
      career({ databaseId: 4 }),
    ];
    expect(toVacancies(rows).map((r) => r.id)).toEqual([1, 4]);
  });
});

describe("loadVacancies", () => {
  it.each([
    ["en", "EN", "Quality Analyst"],
    ["ar", "AR", "محلل جودة"],
  ] as const)("%s: one locale-filtered CMS request, locale-keyed cache entry", async (locale, language, title) => {
    const { result, qc } = await load(locale);
    expect(result).toMatchObject({ status: "cms", roles: [{ title }] });
    expect(stub.graphqlRequests().map((r) => [r.operation, r.variables?.language])).toEqual([["Careers", language]]);
    expect(dehydrate(qc).queries.map((q) => q.queryKey)).toEqual([wpKeys.careers(locale)]);
  });

  it("trims CMS whitespace", async () => {
    const { result } = await load();
    expect(result).toMatchObject({
      status: "cms",
      roles: [{ discipline: "Operations", location: "Muscat", jobType: "Full-time" }],
    });
  });

  it.each(["partial", "null-acf"] as const)("%s: optional fields become null, the row stays", async (scenario) => {
    stub.setScenario(scenario);
    const { result } = await load("ar");
    expect(result).toMatchObject({ status: "cms", roles: [{ discipline: null, location: null, jobType: null }] });
  });

  it("empty CMS answer is `empty`, not an error", async () => {
    stub.setScenario("empty");
    expect((await load()).result).toEqual({ status: "empty" });
  });

  it.each([
    ["graphql-error", "graphql"],
    ["http-error", "http"],
    ["network-error", "network"],
    ["malformed-shape", "missing-root"],
  ] as const)("%s: `error` (%s), never empty, nothing dehydrated", async (scenario, kind) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    stub.setScenario(scenario);
    const { result, qc } = await load();
    expect(result.status).toBe("error");
    expect(result).toMatchObject({ failure: { kind } });
    expect(log).toHaveBeenCalledTimes(1);
    expect(dehydrate(qc).queries).toEqual([]);
  });
});
