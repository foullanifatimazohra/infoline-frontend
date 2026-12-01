import { spawn, type ChildProcess } from "node:child_process";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { test, expect, waitForHydration } from "../support/fixtures";
import { isCmsRequest, trackRequests } from "../support/cms";
import { formatsSection, INSIGHT_PATH, INSIGHT_TITLES } from "../support/insights";
import { h1Text, rendersElementText, robotsMeta } from "../support/html";
import { dirFor, locales, messages } from "../support/messages";
import { aboutFixture } from "../support/about";
import { careersFixture } from "../support/careers";
import { scrollElementTo } from "../support/motion";
import { expectedIndustries } from "../support/industries";
import { expectedSolutions } from "../support/solutions";
import { resolve as resolveStub } from "../../support/cms-stub/fixtures.mjs";

/**
 * Real Next.js server rendering of /[locale]/insights and /[locale]/blog (both
 * views of the Insight content model) against every CMS stub scenario, plus the
 * blog detail route's request accounting.
 *
 * Server-side CMS fetches go through the Next data cache (revalidate 300s), in
 * memory and on disk under `.next/cache/fetch-cache`, so one long-lived server
 * cannot see a scenario change. Each scenario therefore gets its own
 * `next start` process on a separate port, started after the disk cache is
 * deleted. Every scenario asserts that its first request really reached the
 * stub, which proves it was served fresh and not from a stale cache entry.
 *
 * The scenario project runs after the rest of the suite (playwright.config)
 * because it changes the shared stub's global scenario. It uses the same
 * production build and the same loopback endpoint; production caching
 * behavior is not altered anywhere.
 */

const PORT = Number(process.env.E2E_SCENARIO_PORT ?? 3200);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const stubOrigin = new URL(process.env.NEXT_PUBLIC_WPGRAPHQL_ENDPOINT!).origin;

test.use({ baseURL: ORIGIN });
test.setTimeout(90_000);

const SEASONAL = { en: "How to staff a seasonal peak", ar: "كيف تُجهّز فريقك لموسم الذروة" };
const LANGUAGE = { en: "EN", ar: "AR" } as const;

type StubEntry = {
  kind: string;
  operation?: string;
  variables?: { language?: string; first?: number; id?: string; slug?: string; after?: string };
  scenario?: string;
};

/** /insights shows 3 cards, so it must ask for 3 (see INSIGHTS_PAGE_CARDS). */
const CARDS = 3;
/** /blog asks for one grid page (see BLOG_PAGE_SIZE). */
const BLOG_PAGE = 12;

async function stubAdmin(path: string, body?: unknown) {
  const res = await fetch(`${stubOrigin}${path}`, {
    method: body === undefined ? "GET" : "POST",
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!res.ok) throw new Error(`stub ${path} -> ${res.status}`);
  return res.json();
}
const stubOps = async (operation: string) =>
  ((await stubAdmin("/__requests")) as StubEntry[]).filter((r) => r.kind === "graphql" && r.operation === operation);
const stubInsights = async () => stubOps("Insights");
const stubArticles = async () => stubOps("InsightTypeInsights");
const stubPosts = async () =>
  ((await stubAdmin("/__requests")) as StubEntry[]).filter((r) => r.kind === "graphql" && r.operation === "Posts");

async function useScenario(name: string) {
  await stubAdmin("/__reset", {});
  await stubAdmin("/__scenario", { scenario: name });
}

let server: ChildProcess | undefined;

async function startServer() {
  // A cold data cache: nothing from an earlier scenario, run or the main server.
  rmSync(join(process.cwd(), ".next", "cache", "fetch-cache"), { recursive: true, force: true });
  const next = require.resolve("next/dist/bin/next");
  const child = spawn(process.execPath, [next, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    env: { ...process.env, CMS_ISOLATED: "1" },
    stdio: "ignore",
  });
  server = child;
  const deadline = Date.now() + 60_000;
  for (;;) {
    if (child.exitCode !== null) throw new Error("scenario server exited early");
    try {
      if ((await fetch(`${ORIGIN}/en`)).ok) break;
    } catch {
      // not listening yet
    }
    if (Date.now() > deadline) throw new Error("scenario server did not start");
    await new Promise((r) => setTimeout(r, 250));
  }
}

async function stopServer() {
  const child = server;
  server = undefined;
  if (!child || child.exitCode !== null) return;
  await new Promise<void>((done) => {
    child.once("exit", () => done());
    child.kill();
  });
}

/**
 * The last scenario's responses (an empty answer is a cacheable 200) stay in
 * the on-disk Next data cache and would be served to the next run's main
 * server. Leave nothing behind.
 */
test.afterAll(() => {
  rmSync(join(process.cwd(), ".next", "cache", "fetch-cache"), { recursive: true, force: true });
});

/**
 * Every scenario: own server, cold cache, stub on that scenario. `startServer`
 * hits /en once for readiness, which is a different route from /insights, so
 * it never touches the CMS.
 *
 * Outcomes: `cms` (the CMS answered with Insights), `empty` (it answered with
 * none: an empty state, never static items) and `fallback-error` (it could not
 * answer: the locale's static items). Empty and failure must never look alike.
 */
type Outcome = "cms" | "empty" | "fallback-error";

/** A 200 with an unusable body may already be in the Next data cache, so wpFetch asks once more (no-store). */
const requestsFor = (name: string) =>
  ["graphql-error", "partial-errors", "malformed-json", "malformed-shape", "no-data"].includes(name) ? 2 : 1;

function scenarioSuite(name: string, expected: Outcome, body?: () => void) {
  const requestsPerRender = requestsFor(name);
  test.describe(`scenario ${name}`, () => {
    test.describe.configure({ mode: "serial" });

    test.beforeAll(async () => {
      await useScenario(name);
      await startServer();
    });
    test.afterAll(async () => {
      await stopServer();
      await stubAdmin("/__reset", {});
    });

    for (const locale of locales) {
      test(`${locale}: server HTML, hydration, no client refetch -> ${expected}`, async ({
        page,
        request,
        consoleErrors,
      }) => {
        const started = Date.now();
        const res = await request.get(`/${locale}/insights`, { timeout: 45_000 });
        expect(res.status()).toBe(200);
        const html = await res.text();
        expect(Date.now() - started).toBeLessThan(40_000); // a hung CMS must not hang the page

        // Fresh CMS requests for this locale (not a stale cache entry), bounded to the cards shown.
        const asks = (await stubInsights()).filter((r) => r.variables?.language === LANGUAGE[locale]);
        expect(asks).toHaveLength(requestsPerRender);
        for (const ask of asks) {
          expect(ask.scenario).toBe(name);
          expect(ask.variables?.first).toBe(CARDS);
        }
        expect(await stubPosts()).toHaveLength(0); // the legacy Posts feed is not used

        expect(html).toMatch(new RegExp(`<html[^>]*\\blang="${locale}"`));
        expect(html).toMatch(new RegExp(`<html[^>]*\\bdir="${dirFor(locale)}"`));
        expect(html).toContain(`data-content-source="${expected}"`);
        const cards = formatsSection(html);
        const statics = messages[locale].Insights.items;
        if (expected === "cms") {
          expect(cards).toContain(INSIGHT_TITLES.lead[locale]);
          expect(cards).toContain(`href="/${locale}${INSIGHT_PATH.lead}"`);
          for (const item of statics) expect(cards).not.toContain(item.title);
        } else if (expected === "empty") {
          // The CMS has nothing: say so. No static items, no other language.
          expect(cards).toContain("data-empty");
          expect(cards).toContain(messages[locale].InsightsPage.formats.empty);
          for (const item of statics) expect(cards).not.toContain(item.title);
          expect(cards).not.toContain(INSIGHT_TITLES.lead[locale]);
          expect(cards).not.toContain("<h3");
        } else {
          // The CMS failed: static locale items, no empty state, no CMS card.
          expect(cards).not.toContain("data-empty");
          expect(cards).not.toContain(INSIGHT_TITLES.lead[locale]);
          for (const item of statics) expect(cards).toContain(item.title);
        }
        // Metadata never depends on the CMS.
        expect(html).toContain(`<link rel="canonical" href="${ORIGIN}/${locale}/insights"`);
        expect(html).toMatch(/<meta name="robots" content="index, follow"/);

        // Hydration keeps the server markup and starts no CMS traffic.
        const cmsRequests = trackRequests(page, isCmsRequest);
        await page.goto(`/${locale}/insights`, { timeout: 45_000 });
        await waitForHydration(page);
        const section = page.locator("section[data-content-source]");
        await expect(section).toHaveAttribute("data-content-source", expected);
        const settled = (await stubInsights()).length;
        await page.waitForTimeout(1_500);
        await expect(section).toHaveAttribute("data-content-source", expected);
        expect((await stubInsights()).length).toBe(settled); // nothing fetched after hydration
        expect(cmsRequests).toEqual([]);
        expect(consoleErrors).toEqual([]); // no hydration mismatch
        await expect(page.locator("main h1")).toHaveCount(1);
      });
    }

    body?.(); // scenario-specific tests first: they rely on the scenario still being active

    if (expected === "fallback-error") {
      test("recovers on the next render once the CMS is healthy (nothing stays cached as success or failure)", async ({
        request,
      }) => {
        await stubAdmin("/__scenario", { scenario: "ok" });
        for (const locale of locales) {
          const html = await (await request.get(`/${locale}/insights`, { timeout: 45_000 })).text();
          expect(html).toContain('data-content-source="cms"');
          expect(formatsSection(html)).toContain(INSIGHT_TITLES.lead[locale]);
        }
      });
    }
  });
}

/**
 * The Blog listing (`article` Insights, term-side query) in the same scenarios.
 * A reachable CMS decides what shows (articles or an empty state); only a CMS
 * failure falls back to the locale's static posts.
 */
function blogScenarioSuite(name: string, expected: Outcome) {
  const requestsPerRender = requestsFor(name);
  test.describe(`blog listing, scenario ${name}`, () => {
    test.describe.configure({ mode: "serial" });

    test.beforeAll(async () => {
      await useScenario(name);
      await startServer();
    });
    test.afterAll(async () => {
      await stopServer();
      await stubAdmin("/__reset", {});
    });

    for (const locale of locales) {
      test(`${locale}: /blog -> ${expected}`, async ({ page, request, consoleErrors }) => {
        const res = await request.get(`/${locale}/blog`, { timeout: 45_000 });
        expect(res.status()).toBe(200);
        const html = await res.text();
        expect(html).toContain(`data-content-source="${expected}"`);

        // The term-side query carries no language, so EN and AR share one data-cache entry: the
        // first locale asks the CMS (once, or twice for an unusable 200), the second reuses a cached
        // success (and re-asks after a failure). Never Posts, never the all-types list.
        const asks = await stubArticles();
        if (locale === "en") expect(asks).toHaveLength(requestsPerRender);
        else expect(asks.length).toBeLessThanOrEqual(requestsPerRender * 4);
        for (const ask of asks) {
          expect(ask.scenario).toBe(name);
          expect(ask.variables).toMatchObject({ slug: "article", first: BLOG_PAGE });
        }
        expect(await stubPosts()).toHaveLength(0);
        expect(await stubInsights()).toHaveLength(0);

        const titles = messages[locale].Blog.posts.map((post) => post.title);
        const rendered = (text: string) => html.includes(`>${text}<`);
        if (expected === "cms") {
          expect(rendered(INSIGHT_TITLES.lead[locale])).toBe(true);
          expect(html).toContain(`href="/${locale}${INSIGHT_PATH.lead}"`);
          for (const title of titles) expect(rendered(title)).toBe(false);
        } else if (expected === "empty") {
          expect(html).toContain("data-empty");
          expect(html).toContain(messages[locale].Blog.page.empty.title);
          for (const title of titles) expect(rendered(title)).toBe(false);
          expect(rendered(INSIGHT_TITLES.lead[locale])).toBe(false);
          expect(html).not.toContain(`href="/${locale}/blog/`);
        } else {
          expect(html).not.toContain("data-empty");
          for (const title of titles) expect(rendered(title)).toBe(true);
          expect(rendered(INSIGHT_TITLES.lead[locale])).toBe(false);
        }

        const cmsRequests = trackRequests(page, isCmsRequest);
        await page.goto(`/${locale}/blog`, { timeout: 45_000 });
        await waitForHydration(page);
        await expect(page.locator("main")).toHaveAttribute("data-content-source", expected);
        await expect(page.locator("main h1")).toHaveCount(1);
        if (expected === "empty") {
          await expect(page.locator("main [data-empty]")).toBeVisible();
          await expect(page.locator("html")).toHaveAttribute("dir", dirFor(locale));
        }
        expect(cmsRequests).toEqual([]);
        expect(consoleErrors).toEqual([]);
      });
    }

    if (expected === "fallback-error") {
      test("recovers on the next render once the CMS is healthy", async ({ request }) => {
        await stubAdmin("/__scenario", { scenario: "ok" });
        for (const locale of locales) {
          const html = await (await request.get(`/${locale}/blog`, { timeout: 45_000 })).text();
          expect(html).toContain('data-content-source="cms"');
          expect(html).toContain(`>${INSIGHT_TITLES.lead[locale]}<`);
        }
      });
    }
  });
}

const CMS_SLUG = { en: "seasonal-peak", ar: "seasonal-peak-ar" };
const CMS_TITLE = SEASONAL;
/** Scenarios answered with a 200 whose body is unusable (Next may have cached it). */
const BODY_FAILURES = ["graphql-error", "partial-errors", "malformed-json", "malformed-shape", "no-data"];
const notFoundTitle = (locale: "en" | "ar") => messages[locale].Blog.page.single.notFoundTitle;

scenarioSuite("ok", "cms", () => {
  test("production caching is unchanged: a repeat render is served from the Next data cache", async ({
    request,
  }) => {
    await request.get("/en/insights");
    await request.get("/en/insights");
    expect((await stubInsights()).filter((r) => r.variables?.language === "EN")).toHaveLength(1);
  });
});
scenarioSuite("null-acf", "cms");
scenarioSuite("partial", "cms", () => {
  test("a sparse CMS item is still listed and linked to its CMS URI", async ({ request }) => {
    for (const locale of locales) {
      const cards = formatsSection(await (await request.get(`/${locale}/insights`)).text());
      expect(cards).toContain(`href="/${locale}${INSIGHT_PATH.lead}"`);
      expect(cards).not.toContain("data-unlinked");
    }
  });
});

/**
 * Request accounting for blog detail. Server fetches are cached in the Next
 * data cache for the life of a server, so counts are only meaningful on a cold
 * one: this suite owns its server and assumes nothing about earlier tests.
 * (The detail route and its Posts lookups are unchanged by the listing work.)
 */
test.describe("blog detail: cache sharing and request counts (cold server)", () => {
  test.describe.configure({ mode: "serial" });
  test.beforeAll(async () => {
    await useScenario("ok");
    await startServer();
  });
  test.afterAll(async () => {
    await stopServer();
    await stubAdmin("/__reset", {});
  });

  const postSlugs = async () => (await stubOps("PostBySlug")).map((r) => r.variables?.id);
  const listSizes = async (language: string) =>
    (await stubOps("Posts")).filter((r) => r.variables?.language === language).map((r) => r.variables?.first);

  for (const locale of locales) {
    test(`${locale}: the article costs one post lookup plus one locale-list check, and a repeat is fully cached`, async ({ request }) => {
      await stubAdmin("/__reset", {});
      const res = await request.get(`/${locale}/blog/${CMS_SLUG[locale]}`);
      expect(res.status()).toBe(200);
      expect(await res.text()).toContain("Second paragraph.");
      expect(await postSlugs()).toEqual([CMS_SLUG[locale]]);
      expect(await listSizes(LANGUAGE[locale])).toEqual([100]);

      await request.get(`/${locale}/blog/${CMS_SLUG[locale]}`); // repeat: fully cached
      expect(await postSlugs()).toEqual([CMS_SLUG[locale]]);
      expect(await listSizes(LANGUAGE[locale])).toEqual([100]);
    });

    test(`${locale}: an unknown slug costs one lookup for metadata and page together, then is cached`, async ({ request }) => {
      await stubAdmin("/__reset", {});
      const slug = `ghost-${locale}`;
      const res = await request.get(`/${locale}/blog/${slug}`);
      expect(h1Text(await res.text())).toBe(notFoundTitle(locale));
      await request.get(`/${locale}/blog/${slug}`);
      expect(await postSlugs()).toEqual([slug]);
      expect(await stubOps("Posts")).toHaveLength(0); // nothing to locale-check
    });
  }

  // After the lookups above: asserts only what a warm or cold data cache cannot change.
  for (const locale of locales) {
    test(`${locale}: the other locale's slug is a noindex soft 404 and is never rendered`, async ({ request }) => {
      const other = locale === "en" ? "ar" : "en";
      const res = await request.get(`/${locale}/blog/${CMS_SLUG[other]}`);
      const html = await res.text();
      expect(res.status()).toBe(200);
      expect(h1Text(html)).toBe(notFoundTitle(locale));
      expect(h1Text(html)).not.toBe(CMS_TITLE[other]);
      expect(html).not.toContain("Second paragraph.");
      expect(robotsMeta(html)).toMatch(/^noindex/);
    });
  }
});
scenarioSuite("empty", "empty");
scenarioSuite("graphql-error", "fallback-error", () => {
  test("a 200 carrying GraphQL errors is not served from cache once the CMS recovers", async ({ request }) => {
    await request.get("/en/insights"); // outage: the 200 error body is written to the data cache
    await stubAdmin("/__scenario", { scenario: "ok" });
    const html = await (await request.get("/en/insights")).text();
    // Previously pinned as a defect (fallback for the whole revalidate window).
    expect(html).toContain('data-content-source="cms"');
  });

  test("recovery is repeatable and healthy content is cached normally afterwards", async ({ request }) => {
    await stubAdmin("/__reset", {});
    await stubAdmin("/__scenario", { scenario: "ok" });
    const before = (await stubInsights()).length;
    await request.get("/ar/insights"); // AR was cached as an error body earlier in this server's life
    const html = await (await request.get("/ar/insights")).text();
    const asks = (await stubInsights()).length - before;
    // Poisoned entry: each render re-asks fresh (1 cache hit + 1 request); bounded, never a loop.
    expect(asks).toBeGreaterThanOrEqual(1); // it really went back to the CMS
    expect(asks).toBeLessThanOrEqual(2);
    expect(html).toContain('data-content-source="cms"'); // and the recovered content is what renders
    expect(formatsSection(html)).toContain(INSIGHT_TITLES.lead.ar);
  });
});
scenarioSuite("partial-errors", "fallback-error");
scenarioSuite("malformed-json", "fallback-error");
scenarioSuite("malformed-shape", "fallback-error");
scenarioSuite("no-data", "fallback-error");
scenarioSuite("network-error", "fallback-error");
scenarioSuite("http-error", "fallback-error", () => {
  test("an HTTP failure is not cached: the next render retries and recovers", async ({ request }) => {
    await request.get("/en/insights");
    await stubAdmin("/__scenario", { scenario: "ok" });
    const html = await (await request.get("/en/insights")).text();
    expect(html).toContain('data-content-source="cms"');
  });
});
// Timeouts: the client's 10s budget ends the wait and the page falls back.
scenarioSuite("hang", "fallback-error");
scenarioSuite("stalled-body", "fallback-error");

for (const [name, expected] of [
  ["ok", "cms"],
  ["null-acf", "cms"],
  ["partial", "cms"],
  ["empty", "empty"],
  ["graphql-error", "fallback-error"],
  ["partial-errors", "fallback-error"],
  ["http-error", "fallback-error"],
  ["malformed-json", "fallback-error"],
  ["malformed-shape", "fallback-error"],
  ["no-data", "fallback-error"],
  ["network-error", "fallback-error"],
  ["hang", "fallback-error"],
  ["stalled-body", "fallback-error"],
] as [string, Outcome][]) {
  blogScenarioSuite(name, expected);
}

/**
 * Arabic Insights are not published yet (the live CMS today). English is
 * unaffected; Arabic must show an empty state on both views, never the English
 * records and never static English copy presented as CMS content.
 */
test.describe("scenario arabic-insights-unpublished", () => {
  test.describe.configure({ mode: "serial" });
  test.beforeAll(async () => {
    await useScenario("arabic-insights-unpublished");
    await startServer();
  });
  test.afterAll(async () => {
    await stopServer();
    await stubAdmin("/__reset", {});
  });

  test("/en/insights and /en/blog still serve the CMS", async ({ request }) => {
    const insights = await (await request.get("/en/insights")).text();
    expect(insights).toContain('data-content-source="cms"');
    expect(formatsSection(insights)).toContain(INSIGHT_TITLES.lead.en);
    const blog = await (await request.get("/en/blog")).text();
    expect(blog).toContain('data-content-source="cms"');
    expect(blog).toContain(`>${INSIGHT_TITLES.lead.en}<`);
  });

  test("/ar/insights is an empty state: no English record, no static items", async ({ request, page, consoleErrors }) => {
    const html = await (await request.get("/ar/insights")).text();
    expect(html).toContain('data-content-source="empty"');
    const cards = formatsSection(html);
    expect(cards).toContain(messages.ar.InsightsPage.formats.empty);
    expect(cards).not.toContain("<h3");
    for (const key of ["lead", "event", "news"] as const) {
      expect(cards).not.toContain(INSIGHT_TITLES[key].en);
      expect(cards).not.toContain(INSIGHT_TITLES[key].ar);
    }
    for (const item of messages.ar.Insights.items) expect(cards).not.toContain(item.title);
    const asks = (await stubInsights()).filter((r) => r.variables?.language === "AR");
    expect(asks.length).toBeGreaterThan(0);

    await page.goto("/ar/insights");
    await waitForHydration(page);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("section[data-content-source] [data-empty]")).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test("/ar/blog is an empty state: no English article, no static posts", async ({ request }) => {
    const html = await (await request.get("/ar/blog")).text();
    expect(html).toContain('data-content-source="empty"');
    expect(html).toContain("data-empty");
    expect(html).toContain(messages.ar.Blog.page.empty.title);
    expect(html).not.toContain(`>${INSIGHT_TITLES.lead.en}<`);
    expect(html).not.toContain(`>${INSIGHT_TITLES.minimal.en}<`);
    for (const post of messages.ar.Blog.posts) expect(html).not.toContain(`>${post.title}<`);
    expect(html).not.toContain('href="/ar/blog/');
  });

  test("detail: /ar/insights/<slug> never falls back to the English record (locale mismatch)", async ({ request }) => {
    // Polylang answers the unpublished /ar/ lookup with the English record; the language check rejects it.
    const ar = await request.get(`/ar${INSIGHT_PATH.lead}`);
    const html = await ar.text();
    expect(ar.status()).toBe(200);
    expect(h1Text(html)).toBe(messages.ar.Blog.page.single.notFoundTitle);
    expect(robotsMeta(html)).toMatch(/^noindex/);
    expect(html).not.toContain(INSIGHT_TITLES.lead.en);
    expect(html).not.toContain('data-content-source="cms"');
    const asked = (await stubOps("InsightByUri")).map((r) => (r.variables as { uri?: string }).uri);
    expect(asked).toContain(`/ar${INSIGHT_PATH.lead}/`);

    // English is untouched.
    const en = await (await request.get(`/en${INSIGHT_PATH.lead}`)).text();
    expect(h1Text(en)).toBe(INSIGHT_TITLES.lead.en);
  });
});

test.describe("insight detail, CMS failure (http-error)", () => {
  test.describe.configure({ mode: "serial" });
  test.beforeAll(async () => {
    await useScenario("http-error");
    await startServer();
  });
  test.afterAll(async () => {
    await stopServer();
    await stubAdmin("/__reset", {});
  });

  test("an outage is a server error, never a cacheable soft 404, and recovers", async ({ request }) => {
    for (const locale of locales) {
      const res = await request.get(`/${locale}${INSIGHT_PATH.lead}`, { timeout: 45_000 });
      expect(res.status(), locale).toBeGreaterThanOrEqual(500);
      // Locale messages ride in every payload, so look at rendered elements only.
      expect(rendersElementText(await res.text(), messages[locale].Blog.page.single.notFoundTitle), locale).toBe(false);
    }
    await stubAdmin("/__scenario", { scenario: "ok" });
    for (const locale of locales) {
      const html = await (await request.get(`/${locale}${INSIGHT_PATH.lead}`, { timeout: 45_000 })).text();
      expect(h1Text(html)).toBe(INSIGHT_TITLES.lead[locale]);
    }
  });
});

/**
 * More articles than fit one page. The term-side connection mixes languages,
 * so a page of 12 holds only the 6 records of one language and "Load more"
 * still has more. Load more runs as a server action on the page's own origin:
 * the browser never calls the CMS.
 */
test.describe("blog Load more (many-article-insights)", () => {
  test.describe.configure({ mode: "serial" });
  test.beforeAll(async () => {
    await useScenario("many-article-insights");
    await startServer();
  });
  test.afterAll(async () => {
    await stopServer();
    await stubAdmin("/__reset", {});
  });

  for (const locale of locales) {
    test(`${locale}: pages through all 16 articles once, newest first, then the button goes away`, async ({
      page,
      consoleErrors,
    }) => {
      const cmsRequests = trackRequests(page, isCmsRequest);
      const baseline = (await stubArticles()).length;
      const actions: string[] = [];
      page.on("request", (r) => {
        if (r.method() === "POST" && r.headers()["next-action"]) actions.push(new URL(r.url()).origin);
      });
      await page.goto(`/${locale}/blog`, { timeout: 45_000 });
      await waitForHydration(page);

      const grid = page.locator("main h3");
      const button = page.getByRole("button", { name: messages[locale].Blog.page.loadMore });
      const title = (n: number) => (locale === "ar" ? `مقال إضافي ${n}` : `Bulk article ${n}`);

      await expect(grid).toHaveCount(6); // lead, minimal, bulk 1-4 (one language of a 12-record page)
      await expect(button).toBeVisible();
      // EN and AR share the term-side cache entries (no language in the query): the second locale may add none.
      expect((await stubArticles()).length - baseline).toBeLessThanOrEqual(1);

      await button.click();
      await expect(grid).toHaveCount(12);
      await button.click();
      await expect(grid).toHaveCount(16);
      await expect(button).toHaveCount(0);

      const titles = await grid.allTextContents();
      expect(new Set(titles).size).toBe(16); // no duplicates
      expect(titles.slice(0, 2)).toEqual([INSIGHT_TITLES.lead[locale], INSIGHT_TITLES.minimal[locale]]);
      expect(titles.slice(2)).toEqual(Array.from({ length: 14 }, (_, i) => title(i + 1)));
      for (const heading of titles) expect(heading).not.toContain(locale === "en" ? "مقال" : "Bulk");

      // The next pages were asked of the CMS by the server, with the cursor, from the same article term.
      const asks = (await stubArticles()).slice(baseline);
      expect(asks.length).toBeLessThanOrEqual(3);
      expect(asks.every((a) => a.variables?.slug === "article")).toBe(true);
      expect(asks.filter((a) => a.variables?.after).length).toBe(Math.max(0, asks.length - (asks[0]?.variables?.after ? 0 : 1)));
      expect(actions.length).toBe(2);
      expect(actions.every((origin) => origin === ORIGIN)).toBe(true);
      expect(cmsRequests).toEqual([]);
      expect(consoleErrors).toEqual([]);
    });
  }
});

/** The CMS fails while the browser asks for the next page (cold server: failures are never cached, successes are). */
test.describe("blog Load more failure (many-article-insights)", () => {
  test.describe.configure({ mode: "serial" });
  test.beforeAll(async () => {
    await useScenario("many-article-insights");
    await startServer();
  });
  test.afterAll(async () => {
    await stopServer();
    await stubAdmin("/__reset", {});
  });

  // English only: Arabic shares the same cached term-side pages (no language in the query).
  for (const locale of ["en"] as const) {
    test(`${locale}: a failed Load more keeps the list, shows an alert and can be retried`, async ({ page }) => {
      await page.goto(`/${locale}/blog`, { timeout: 45_000 });
      await waitForHydration(page);
      const grid = page.locator("main h3");
      await expect(grid).toHaveCount(6);

      await stubAdmin("/__scenario", { scenario: "http-error" });
      const button = page.getByRole("button", { name: messages[locale].Blog.page.loadMore });
      await button.click();
      await expect(page.locator('p[role="alert"]')).toHaveText(messages[locale].Blog.page.loadMoreError);
      await expect(grid).toHaveCount(6);

      await stubAdmin("/__scenario", { scenario: "many-article-insights" });
      await button.click();
      await expect(grid).toHaveCount(12);
      await expect(page.locator('p[role="alert"]')).toHaveCount(0);
    });
  }
});

/**
 * An Arabic article exists but sits behind more than five consecutive pages of
 * English-only records. The bounded scan must not conclude "no articles": the
 * page keeps Load more (no empty state), and continuing reaches the article.
 */
test.describe("scenario arabic-articles-buried", () => {
  test.describe.configure({ mode: "serial" });
  test.beforeAll(async () => {
    await useScenario("arabic-articles-buried");
    await startServer();
  });
  test.afterAll(async () => {
    await stopServer();
    await stubAdmin("/__reset", {});
  });

  test("/ar/blog is not an empty state; Load more finds the Arabic articles", async ({ page, request, consoleErrors }) => {
    const html = await (await request.get("/ar/blog", { timeout: 45_000 })).text();
    expect(html).toContain('data-content-source="cms"');
    expect(html).not.toContain("data-empty");
    expect((await stubArticles()).length).toBe(6); // first page + at most five skipped pages

    await page.goto("/ar/blog", { timeout: 45_000 });
    await waitForHydration(page);
    const grid = page.locator("main h3");
    await expect(grid).toHaveCount(0);
    await page.getByRole("button", { name: messages.ar.Blog.page.loadMore }).click();
    await expect(grid).toHaveText([INSIGHT_TITLES.lead.ar, INSIGHT_TITLES.minimal.ar]);
    await expect(page.getByRole("button", { name: messages.ar.Blog.page.loadMore })).toHaveCount(0);
    expect(consoleErrors).toEqual([]);
  });

  test("/en/blog is unaffected", async ({ request }) => {
    const html = await (await request.get("/en/blog")).text();
    expect(html).toContain('data-content-source="cms"');
    expect(html).toContain(">English only 1<");
  });
});

test.describe("locale isolation of the cache", () => {
  test.describe.configure({ mode: "serial" });
  test.beforeAll(async () => {
    await useScenario("ok");
    await startServer();
  });
  test.afterAll(async () => {
    await stopServer();
    await stubAdmin("/__reset", {});
  });

  test("EN and AR are cached separately and never mix", async ({ request }) => {
    const en = formatsSection(await (await request.get("/en/insights")).text());
    const ar = formatsSection(await (await request.get("/ar/insights")).text());
    expect(en).toContain(INSIGHT_TITLES.lead.en);
    expect(en).not.toContain(INSIGHT_TITLES.lead.ar);
    expect(ar).toContain(INSIGHT_TITLES.lead.ar);
    expect(ar).not.toContain(INSIGHT_TITLES.lead.en);
    const languages = (await stubInsights()).map((r) => r.variables?.language).sort();
    expect(languages).toEqual(["AR", "EN"]);

    // The blog is one more view of the same content: one term-side request per locale.
    const blogEn = await (await request.get("/en/blog")).text();
    const blogAr = await (await request.get("/ar/blog")).text();
    expect(blogEn).toContain(INSIGHT_TITLES.lead.en);
    expect(blogEn).not.toContain(INSIGHT_TITLES.lead.ar);
    expect(blogAr).toContain(INSIGHT_TITLES.lead.ar);
    expect(blogAr).not.toContain(INSIGHT_TITLES.lead.en);
    // The term query has no language, so both locales share one cached CMS answer and filter it per locale.
    expect((await stubArticles()).map((r) => r.variables?.slug)).toEqual(["article"]);
  });
});

test.describe("stub image through next/image", () => {
  test.beforeAll(async () => {
    await useScenario("ok");
    await startServer();
  });
  test.afterAll(async () => {
    await stopServer();
    await stubAdmin("/__reset", {});
  });

  test("the optimizer's verdict on a stub-hosted CMS image", async ({ request }) => {
    const cards = formatsSection(await (await request.get("/en/insights")).text());
    const img = [...cards.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
    const src = img.map((tag) => /\bsrc="(\/_next\/image\?[^"]+)"/.exec(tag)?.[1]).find(Boolean);
    expect(src, "CMS card image uses next/image").toBeTruthy();
    const res = await request.get(src!.replaceAll("&amp;", "&"));
    test.info().annotations.push({ type: "image-optimizer-status", description: String(res.status()) });
    expect(res.status()).toBe(200);
  });
});

/**
 * Blog detail against each failing or empty scenario, on its own server and a
 * cold data cache. A CMS failure is an error response, never the "not found"
 * page; an empty answer is the noindex soft 404.
 */
function blogScenario(name: string, outcome: "error" | "not-found") {
  test.describe(`blog detail, scenario ${name}`, () => {
    test.describe.configure({ mode: "serial" });
    test.beforeAll(async () => {
      await useScenario(name);
      await startServer();
    });
    test.afterAll(async () => {
      await stopServer();
      await stubAdmin("/__reset", {});
    });

    // Next resolves the lookup twice on a failing render (generateMetadata runs again for
    // the error response), and failures are not in the data cache, so each costs a request.
    // A 200 with an unusable body is cached: the second lookup finds it, discards it and
    // asks once more (no-store), so the whole render costs 3 instead of 2.
    const asksPerRender = BODY_FAILURES.includes(name) ? 3 : 2;

    test(`en: a CMS post lookup is ${outcome}`, async ({ request }) => {
      // No wall-clock budget: a hung CMS fails the request timeout, and the exact request
      // counts below show each lookup ended at the client's own timeout instead of retrying.
      const res = await request.get(`/en/blog/${CMS_SLUG.en}`, { timeout: 45_000 });
      const html = await res.text();
      const asks = await stubOps("PostBySlug");
      expect(asks).toHaveLength(outcome === "error" ? asksPerRender : 1);
      for (const ask of asks) expect(ask.scenario).toBe(name);
      expect(html).not.toContain("Second paragraph.");
      // Neither the 500 page nor the soft 404 carries the shared closing CTA.
      expect(html).not.toMatch(new RegExp(String.raw`<h2[^>]*>\s*${messages.en.HomeV1.cta.title}`));
      expect(await stubOps("Posts")).toHaveLength(0); // never got as far as a locale check
      if (outcome === "error") {
        expect(res.status()).toBe(500);
        expect(h1Text(html)).not.toBe(notFoundTitle("en")); // not the "not found" page
        expect(h1Text(html)).not.toBe(CMS_TITLE.en);
        // Next's error response carries noindex; the CMS post must never be advertised as indexable.
        expect(robotsMeta(html)).toMatch(/^noindex/);
      } else {
        expect(res.status()).toBe(200);
        expect(h1Text(html)).toBe(notFoundTitle("en"));
        expect(robotsMeta(html)).toMatch(/^noindex/);
      }
    });

    if (outcome === "error") {
      test("static posts never depend on the CMS", async ({ request }) => {
        const post = messages.en.Blog.posts[0];
        const before = (await stubOps("PostBySlug")).length;
        const res = await request.get(`/en/blog/${post.slug}`);
        expect(res.status()).toBe(200);
        expect(h1Text(await res.text())).toBe(post.title);
        // No CMS call for a static slug (the count did not move).
        expect(await stubOps("PostBySlug")).toHaveLength(before);
      });

      test("recovers on the next render once the CMS is healthy; the failure was not cached", async ({ request }) => {
        // Fails (rather than passing vacuously) if the failing render above never ran.
        const failed = (await stubOps("PostBySlug")).length;
        expect(failed).toBeGreaterThanOrEqual(1);
        await stubAdmin("/__scenario", { scenario: "ok" });
        for (const locale of locales) {
          const res = await request.get(`/${locale}/blog/${CMS_SLUG[locale]}`, { timeout: 45_000 });
          expect(res.status()).toBe(200);
          const html = await res.text();
          expect(h1Text(html)).toBe(CMS_TITLE[locale]);
          expect(html).toContain("Second paragraph.");
        }
        // Healthy answers came from the CMS afresh: the outage left nothing cached.
        const after = await stubOps("PostBySlug");
        expect(after.length).toBeGreaterThan(failed);
        expect(after.at(-1)?.scenario).toBe("ok");
      });
    }
  });
}
for (const name of ["graphql-error", "partial-errors", "http-error", "malformed-json", "malformed-shape", "no-data", "network-error", "hang", "stalled-body"]) {
  blogScenario(name, "error");
}
blogScenario("empty", "not-found");

/**
 * Legal pages, scenario `partial`: the CMS has the English page but no Arabic
 * translation. Arabic must be a real 404, never the English copy.
 */
test.describe("legal pages, scenario partial (no Arabic translation)", () => {
  test.describe.configure({ mode: "serial" });
  test.beforeAll(async () => {
    await useScenario("partial");
    await startServer();
  });
  test.afterAll(async () => {
    await stopServer();
    await stubAdmin("/__reset", {});
  });

  for (const slug of ["privacy-policy", "terms-and-conditions"]) {
    test(`${slug}: en renders, ar is a 404 without English fallback`, async ({ request }) => {
      const en = await request.get(`/en/${slug}`, { timeout: 45_000 });
      expect(en.status()).toBe(200);
      expect(h1Text(await en.text())).not.toBe("");

      const ar = await request.get(`/ar/${slug}`, { timeout: 45_000 });
      expect(ar.status()).toBe(404);
      const html = await ar.text();
      expect(html).not.toContain("data-cms-body");
      expect(html).not.toContain("Stub English");
      expect(h1Text(html)).not.toMatch(/Privacy Policy|Terms & Conditions/);
    });
  }
});

/**
 * Navigation menus. An empty CMS menu (Content Team gap) and a failing CMS
 * request both render NO menu items: never the old static menu, never a crash.
 * The header keeps its logo, language switcher and CTA either way, and the
 * wrapper's data attribute says which outcome it was (empty vs error).
 */
for (const [scenario, status] of [
  ["empty", "empty"],
  ["graphql-error", "error"],
  ["http-error", "error"],
  ["network-error", "error"],
] as const) {
  test.describe(`navigation menus, scenario ${scenario}`, () => {
    test.describe.configure({ mode: "serial" });
    test.beforeAll(async () => {
      await useScenario(scenario);
      await startServer();
    });
    test.afterAll(async () => {
      await stopServer();
      await stubAdmin("/__reset", {});
    });

    for (const locale of locales) {
      test(`/${locale}: header and footer render without menu items (${status})`, async ({ page }) => {
        const response = await page.goto(`/${locale}/about`, { timeout: 45_000 });
        expect(response?.status()).toBe(200);
        await expect(page.locator("header")).toHaveAttribute("data-nav-status", status);
        await expect(page.locator("footer")).toHaveAttribute("data-nav-status", status);
        await expect(page.locator("footer")).toHaveAttribute("data-legal-status", status);
        // No menu, no static fallback.
        await expect(page.locator("header nav")).toHaveCount(0);
        await expect(page.locator("header").getByRole("link", { name: messages[locale].Header.cta.label }).first()).toBeAttached();
        await expect(page.locator("footer").getByRole("link", { name: /privacy|الخصوصية/i })).toHaveCount(0);
        for (const word of ["Solutions", "الحلول"]) {
          await expect(page.locator("footer").getByText(word, { exact: true })).toHaveCount(0);
        }
        // The rest of the chrome is intact.
        await expect(page.locator("header img").first()).toBeVisible();
        // The page body still renders; with no About CMS content the hero h1 is the
        // approved fallback (owner direction 2026-12-01), never a menu item.
        await expect(page.locator("main")).toBeVisible();
        await expect(page.locator("main h1")).toHaveCount(1);
      });
    }
  });
}

/**
 * Case Studies and the Home clients row, per CMS scenario (own server, cold
 * cache, as above). Outcomes: `cms`, `empty` (the CMS answered with none) and
 * `error` (it could not answer). None of them ever shows static content, and
 * empty and failure never look alike.
 */
for (const [scenario, state] of [
  ["ok", "cms"],
  ["empty", "empty"],
  ["graphql-error", "error"],
] as const) {
  test.describe(`case studies scenario ${scenario}`, () => {
    test.describe.configure({ mode: "serial" });

    test.beforeAll(async () => {
      await useScenario(scenario);
      await startServer();
    });
    test.afterAll(async () => {
      await stopServer();
      await stubAdmin("/__reset", {});
    });

    for (const locale of locales) {
      test(`${locale}: ${state}`, async ({ page, consoleErrors }) => {
        const res = await page.goto(`/${locale}/case-studies`, { timeout: 45_000 });
        expect(res?.status()).toBe(200);
        await waitForHydration(page);
        const copy = messages[locale].CaseStudiesPage;

        // Fresh CMS requests for this locale, asked for the right language (not a stale cache hit).
        const asked = (await stubOps("CaseStudies")).filter((r) => r.variables?.language === LANGUAGE[locale]);
        expect(asked.length).toBeGreaterThan(0);
        expect(asked.every((r) => r.scenario === scenario)).toBe(true);

        // The hero headline is the CMS hub heading (Slice 15): no CMS data, no h1 (no static fallback).
        const hubs = resolveStub("Hubs", {}, "full").caseStudiesSettings as {
          caseStudiesHub: { hubHeading: string };
          caseStudiesHubAr: { hubHeadingAr: string };
        };
        const hubHeading = locale === "ar" ? hubs.caseStudiesHubAr.hubHeadingAr : hubs.caseStudiesHub.hubHeading;
        if (state === "cms") {
          await expect(page.locator("main h1")).toHaveCount(1);
          await expect(page.locator("main h1")).toContainText(hubHeading);
        } else {
          // No CMS hub: the accepted pre-CMS headline is the fallback (owner direction 2026-12-01).
          await expect(page.locator("main h1")).toHaveCount(1);
          await expect(page.locator("main h1")).toContainText(messages[locale].CaseStudiesPage.fallback.headingLead);
        }

        if (state === "cms") {
          await expect(page.locator("main article")).toHaveCount(3);
          await expect(page.locator("[data-case-studies-state]")).toHaveCount(0);
        } else {
          await expect(page.locator("main article")).toHaveCount(0);
          const notice = page.locator(`[data-case-studies-state=${state}]`);
          await expect(notice).toHaveText(state === "empty" ? copy.states.empty : copy.states.unavailable);
          // No static chapters, no hero panel, no CMS-owned band.
          await expect(page.locator("main > section").first().locator("ul")).toHaveCount(0);
          await expect(page.locator("main > section")).toHaveCount(2); // hero + notice only
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
        expect(consoleErrors).toEqual([]);
      });
    }

    if (state === "error") {
      test("recovers on the next render once the CMS is healthy (the failure is not cached)", async ({ request }) => {
        await stubAdmin("/__scenario", { scenario: "ok" });
        for (const locale of locales) {
          const html = await (await request.get(`/${locale}/case-studies`, { timeout: 45_000 })).text();
          expect(html).not.toContain("data-case-studies-state");
          expect(html.match(/<article/g)).toHaveLength(3);
        }
      });
    }
  });
}

test.describe("home clients scenario many-clients (18 logos)", () => {
  test.describe.configure({ mode: "serial" });
  // The default project reduces motion; the ticker structure needs motion allowed.
  test.use({ reducedMotion: "no-preference" });

  test.beforeAll(async () => {
    await useScenario("many-clients");
    await startServer();
  });
  test.afterAll(async () => {
    await stopServer();
    await stubAdmin("/__reset", {});
  });

  const track = (page: import("@playwright/test").Page) => page.locator("[data-clients-layout=ticker] ul");
  const trackX = (page: import("@playwright/test").Page) =>
    track(page).evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

  for (const locale of locales) {
    for (const width of [1440, 390]) {
      test(`${locale} @${width}: more than ten logos stay on one row as a ticker, full size, no overflow`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`/${locale}`, { timeout: 45_000 });
        await waitForHydration(page);
        await expect(page.locator("[data-clients-layout=ticker]")).toHaveCount(1);
        await scrollElementTo(page, track(page), 200);

        const imgs = track(page).locator("img");
        await expect(imgs).toHaveCount(36); // 18 + the seamless-loop copy
        await expect(track(page).locator("img:not([aria-hidden=true])")).toHaveCount(18);
        // One synchronous read of every logo: `boundingBox()` is viewport-relative, so measuring
        // them one await at a time lets lazy-image layout shifts move the strip between reads
        // and fake a second row (the original flake at 390).
        const geometry = await imgs.evaluateAll((els) =>
          els.map((el) => {
            const r = el.getBoundingClientRect();
            return { top: Math.round(r.top), height: Math.round(r.height), left: r.left, right: r.right };
          }),
        );
        const tops = new Set<number>(geometry.map((g) => g.top));
        for (const [i, g] of geometry.entries()) {
          expect(g.height).toBe(88); // never shrunk below the Figma logo height
          // Off-screen ticker logos are lazy-loaded by design; only those in view must have loaded.
          if (g.left >= 0 && g.right <= width) {
            await expect.poll(() => imgs.nth(i).evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
          }
        }
        expect(tops.size).toBe(1); // one row
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      });
    }
  }

  test.describe("motion allowed", () => {
    test.use({ reducedMotion: "no-preference" });
    test("the ticker moves", async ({ page }) => {
      await page.goto("/en", { timeout: 45_000 });
      await waitForHydration(page);
      await scrollElementTo(page, track(page), 200);
      const a = await trackX(page);
      await expect.poll(async () => (await trackX(page)) !== a, { timeout: 5000 }).toBe(true);
    });
  });
  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });
    for (const width of [1440, 390]) {
      test(`@${width}: all 18 logos stay reachable (wrapped, unclipped, no duplicate set, no overflow)`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/en", { timeout: 45_000 });
        await waitForHydration(page);
        const wrapped = page.locator("[data-logo-marquee=wrapped]");
        await expect(wrapped).toHaveCount(1);
        await expect(page.locator("[data-logo-marquee=ticker]")).toHaveCount(0);
        await scrollElementTo(page, wrapped, 200);
        const imgs = wrapped.locator("img");
        await expect(imgs).toHaveCount(18); // one set
        await expect(wrapped.locator("img[aria-hidden=true]")).toHaveCount(0);
        const box = (await wrapped.boundingBox())!;
        for (const img of await imgs.all()) {
          await img.scrollIntoViewIfNeeded();
          const b = (await img.boundingBox())!;
          expect(b.x).toBeGreaterThanOrEqual(box.x - 1);
          expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width + 1);
          await expect(img).toBeVisible();
          await expect(img).toHaveAttribute("alt", /\S/); // non-empty alt (CMS fixture alts are "Example Ministry N")
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      });
    }
  });
});

/**
 * Home Partners against CMS states with no partner records: the CMS answers
 * with clients only (today's live state, `no-partners`), answers with nothing
 * (`empty`) or fails (`graphql-error`). The dark band, glow and CMS heading
 * stay; both rows are omitted; no static logos ever take their place.
 */
const PARTNER_STATES = [
  { name: "no-partners", status: "empty" },
  { name: "empty", status: "empty" },
  { name: "graphql-error", status: "error" },
] as const;

for (const { name, status } of PARTNER_STATES) {
  test.describe(`home partners scenario ${name}`, () => {
    test.describe.configure({ mode: "serial" });

    test.beforeAll(async () => {
      await useScenario(name);
      await startServer();
    });
    test.afterAll(async () => {
      await stopServer();
      await stubAdmin("/__reset", {});
    });

    for (const locale of locales) {
      for (const width of [1440, 390]) {
        test(`${locale} @${width}: no CMS partner rows: the approved static rows, section and heading kept, no overflow`, async ({ page }) => {
          await page.setViewportSize({ width, height: 900 });
          const response = await page.goto(`/${locale}`, { timeout: 45_000 });
          await waitForHydration(page);
          const section = page.locator(`section[data-partners-status=${status}]`);
          await expect(section).toHaveCount(1);
          // Owner direction 2026-12-01: the approved 8 + 9 rows (lib/clients-fallback.ts), never merged with CMS rows.
          await expect(section.locator(".partners-marquee")).toHaveCount(2);
          await expect(section.locator("div[aria-hidden=true][class*=radial-gradient]")).toHaveCount(1);
          expect(await response!.text()).toContain("/assets/partners/");
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
        });
      }
    }
  });
}

/**
 * /[locale]/industries against the CMS scenarios: a dynamic record count, no
 * records, a failing CMS and CMS records whose optional fields are all empty.
 * Whatever the CMS says is what the page shows: no static sector copy ever
 * takes its place, and the layout never overflows.
 */
type IndustriesScenario = { name: string; cards: number | "partial"; state: "empty" | "error" | null };
const INDUSTRIES_SCENARIOS: IndustriesScenario[] = [
  { name: "many-industries", cards: 9, state: null },
  { name: "empty", cards: 0, state: "empty" },
  { name: "graphql-error", cards: 0, state: "error" },
  { name: "partial", cards: "partial", state: null },
];

for (const scenario of INDUSTRIES_SCENARIOS) {
  test.describe(`industries scenario ${scenario.name}`, () => {
    test.describe.configure({ mode: "serial" });

    test.beforeAll(async () => {
      await useScenario(scenario.name);
      await startServer();
    });
    test.afterAll(async () => {
      await stopServer();
      await stubAdmin("/__reset", {});
    });

    for (const locale of locales) {
      for (const width of [1440, 390]) {
        test(`${locale} @${width}`, async ({ page }) => {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`/${locale}/industries`, { timeout: 45_000 });
          await waitForHydration(page);
          const cards = page.locator("article[id^='sec-']");
          const t = messages[locale].IndustriesPage;
          const retired = t.sectors.items;
          const text = (await page.locator("main").innerText()).replace(/\s+/g, " ");

          if (scenario.cards === "partial") {
            // One record with every optional field empty: a bare card, no placeholder art or text.
            await expect(cards).toHaveCount(1);
            await expect(cards.first().locator("h3")).toBeVisible();
            await expect(cards.first().locator("a")).toHaveCount(0);
            await expect(cards.first().locator("img")).toHaveCount(0);
            await expect(cards.first()).not.toContainText(t.sectors.summaryLabel);
          } else {
            await expect(cards).toHaveCount(scenario.cards);
          }
          if (scenario.cards === 9) {
            await expect(page.locator("main > section").first().locator("ul a")).toHaveCount(9);
            await expect(cards.nth(8).locator("h3")).toBeVisible();
            await expect(cards.nth(8)).toContainText("09");
          }
          if (scenario.state) {
            await expect(page.locator(`[data-industries-state=${scenario.state}]`)).toHaveText(
              scenario.state === "empty" ? t.states.empty : t.states.unavailable,
            );
            await expect(page.locator("main > section").first().locator("ul a")).toHaveCount(0);
          }
          // Never the retired static card copy, whatever the CMS did. (Titles are not
          // checked: the static, non-CMS FAQ answer legitimately names the sectors.)
          for (const s of retired) {
            expect(text).not.toContain(s.headline);
            expect(text).not.toContain(s.summary.slice(0, 40));
          }
          expect(text).not.toMatch(/\[[^\]]*\]|undefined|\bnull\b/);
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
        });
      }
    }
  });
}

/**
 * /[locale]/solutions against the CMS scenarios: a dynamic record count, no
 * records, a failing CMS and CMS records whose optional fields are all empty.
 * Whatever the CMS says is what the page shows: no static catalogue copy ever
 * takes its place, and the layout never overflows.
 */
type SolutionsScenario = { name: string; services: number | "partial"; state: "empty" | "error" | null };
const SOLUTIONS_SCENARIOS: SolutionsScenario[] = [
  { name: "many-solutions", services: 10, state: null },
  { name: "empty", services: 0, state: "empty" },
  { name: "graphql-error", services: 0, state: "error" },
  { name: "partial", services: "partial", state: null },
];

for (const scenario of SOLUTIONS_SCENARIOS) {
  test.describe(`solutions scenario ${scenario.name}`, () => {
    test.describe.configure({ mode: "serial" });

    test.beforeAll(async () => {
      await useScenario(scenario.name);
      await startServer();
    });
    test.afterAll(async () => {
      await stopServer();
      await stubAdmin("/__reset", {});
    });

    for (const locale of locales) {
      for (const width of [1440, 390]) {
        test(`${locale} @${width}`, async ({ page }) => {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(`/${locale}/solutions`, { timeout: 45_000 });
          await waitForHydration(page);
          const t = messages[locale].SolutionsPage;
          const index = page.locator("main > section").first().locator("ul li");
          const rows = page.locator(width >= 1024 ? "#catalogue button[id^='cat-btn-']:visible" : "#catalogue button[id^='cat-btn-m-']:visible");
          const text = (await page.locator("main").innerText()).replace(/s+/g, " ");

          if (scenario.services === "partial") {
            // One bare record: a title only, no photo, no button, no placeholder text.
            await expect(rows).toHaveCount(1);
            await expect(page.locator("#catalogue a:visible[href*='/contact']")).toHaveCount(0);
            await expect(page.locator("#catalogue img[src*='stub-media']")).toHaveCount(0);
          } else {
            await expect(rows).toHaveCount(scenario.services);
          }
          if (scenario.services === 10) {
            await expect(index).toHaveCount(11); // ten CMS services + the managed-branch entry
            await expect(index.last()).toContainText("11");
          }
          if (scenario.state) {
            await expect(page.locator(`[data-solutions-state=${scenario.state}]`)).toHaveText(
              scenario.state === "empty" ? t.states.empty : t.states.unavailable,
            );
            await expect(index).toHaveCount(1); // only the managed-branch entry remains
          }
          // Never the retired static catalogue copy, whatever the CMS did.
          expect(text).not.toContain("You own the customer");
          expect(text).not.toContain("Standard service level 80/20");
          expect(text).not.toMatch(/[[^]]*]|undefined|null/);
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
        });
      }
    }
  });
}

/**
 * Order by `menuOrder` (Backend contract 2026-11-15). The `shuffled-order` scenario stores Solutions and
 * Industries in the REVERSE of their `menuOrder`; the stub applies `orderby: MENU_ORDER` only when the
 * query asks for it, like WPGraphQL. Every place that lists them must therefore show the same,
 * menuOrder-ascending sequence: the catalogue rail, the hero index, the catalogue anchors, the standalone
 * page's rail, the industry cards, their anchors and the Home highlights (solutions + industries rail).
 */
test.describe("menuOrder ordering is the same everywhere (shuffled-order scenario)", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    await useScenario("shuffled-order");
    await startServer();
  });
  test.afterAll(async () => {
    await stopServer();
    await stubAdmin("/__reset", {});
  });

  for (const locale of locales) {
    test(`${locale}: solutions`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const sol = expectedSolutions(locale);
      expect(sol.menuOrders).toEqual([...sol.menuOrders].sort((a, b) => (a as number) - (b as number)));

      await page.goto(`/${locale}/solutions`, { timeout: 45_000 });
      await waitForHydration(page);
      const index = page.locator("main > section").first().locator("ul li");
      for (const [i, title] of sol.titles.entries()) await expect(index.nth(i)).toContainText(title);
      await expect(index).toHaveCount(sol.titles.length + 1);
      const rail = page.locator("#catalogue button[id^='cat-btn-']:visible");
      await expect(rail).toHaveCount(sol.titles.length);
      for (const [i, title] of sol.titles.entries()) await expect(rail.nth(i)).toContainText(title);
      const anchors = await page.locator("#catalogue span[id^='cat-']").evaluateAll((els) => els.map((e) => e.id.slice(4)));
      expect(anchors.map((a) => decodeURIComponent(a))).toEqual(sol.slugs);

      await page.goto(`/${locale}/solutions/managed-branch-retail`, { timeout: 45_000 });
      await waitForHydration(page);
      const standalone = page.locator("nav a[href*='/solutions#cat-']");
      await expect(standalone).toHaveCount(sol.titles.length);
      for (const [i, title] of sol.titles.entries()) await expect(standalone.nth(i)).toContainText(title);
    });

    test(`${locale}: industries`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const ind = expectedIndustries(locale);
      expect(ind.menuOrders).toEqual([...ind.menuOrders].sort((a, b) => (a as number) - (b as number)));

      await page.goto(`/${locale}/industries`, { timeout: 45_000 });
      await waitForHydration(page);
      const cards = page.locator("article[id^='sec-']");
      await expect(cards).toHaveCount(ind.titles.length);
      for (const [i, title] of ind.titles.entries()) {
        await expect(cards.nth(i).locator("h3")).toHaveText(title);
        await expect(cards.nth(i)).toHaveAttribute("id", `sec-${ind.slugs[i]}`);
        await expect(cards.nth(i)).toContainText(String(i + 1).padStart(2, "0"));
      }
      const links = page.locator("main > section").first().locator("ul a");
      for (const [i, title] of ind.titles.entries()) await expect(links.nth(i)).toContainText(title);
    });

    test(`${locale}: Home highlights follow the same order`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      const sol = expectedSolutions(locale);
      const ind = expectedIndustries(locale);
      await page.goto(`/${locale}`, { timeout: 45_000 });
      await waitForHydration(page);
      const solutionLinks = await page.locator("a[href*='/solutions#cat-']").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
      expect(solutionLinks.map((h) => decodeURIComponent(h!.split("#cat-")[1]))).toEqual(sol.slugs);
      const industryLinks = await page.locator("a[href*='/industries#sec-']").evaluateAll((els) => els.map((e) => e.getAttribute("href")));
      expect(industryLinks.map((h) => decodeURIComponent(h!.split("#sec-")[1]))).toEqual(ind.slugs);
    });
  }
});

/**
 * FE-01: CMS solution icons are CSS masks, and a mask image is fetched in CORS
 * mode while the CMS upload host sends no CORS header. They must therefore be
 * resolved to a same-origin URL (the next/image optimizer) that actually loads.
 */
test.describe("cms solution icons resolve to a same-origin, loadable mask", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeAll(async () => {
    await useScenario("many-solutions");
    await startServer();
  });
  test.afterAll(async () => {
    await stopServer();
    await stubAdmin("/__reset", {});
  });

  const maskIcons = (page: import("@playwright/test").Page, scope: string) =>
    page.locator(`${scope} [role=img][style*="mask-image"]`);

  async function expectSameOriginLoadableMask(icon: import("@playwright/test").Locator) {
    const mask = await icon.first().evaluate((el) => {
      const raw = getComputedStyle(el).maskImage || getComputedStyle(el).webkitMaskImage;
      return /url\("?([^")]+)"?\)/.exec(raw)?.[1] ?? "";
    });
    const url = new URL(mask, icon.page().url());
    expect(url.pathname).toBe("/_next/image"); // never the CMS host directly
    expect(url.origin).toBe(new URL(icon.page().url()).origin); // same origin as the page
    const decoded = await icon.first().evaluate(
      (_el, src) =>
        new Promise<{ ok: boolean; w: number }>((resolve) => {
          const img = new Image();
          img.onload = () => resolve({ ok: true, w: img.naturalWidth });
          img.onerror = () => resolve({ ok: false, w: 0 });
          img.src = src;
        }),
      mask,
    );
    expect(decoded.ok).toBe(true);
    expect(decoded.w).toBeGreaterThan(0);
  }

  for (const locale of locales) {
    for (const width of [1440, 390]) {
      test(`${locale} @${width}: catalogue icon keeps its size and loads`, async ({ page }) => {
        const errors: string[] = [];
        page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
        await page.setViewportSize({ width, height: 900 });

        await page.goto(`/${locale}/solutions`, { timeout: 45_000 });
        await waitForHydration(page);
        // The first service is open by default on both layouts.
        const catalogueIcon = maskIcons(page, "#catalogue").locator("visible=true");
        await expect(catalogueIcon).toHaveCount(1);
        const box = (await catalogueIcon.boundingBox())!;
        expect([Math.round(box.width), Math.round(box.height)]).toEqual([24, 24]); // size-6, unchanged
        await expectSameOriginLoadableMask(catalogueIcon);

        expect(errors.filter((e) => /hydrat|mismatch|did not match/i.test(e))).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      });
    }
  }
});

/**
 * FE-02: the home Industries rail with a dynamic record count. The open card
 * keeps its approved width, closed pills only narrow when needed, and nothing
 * is clipped or unreachable, at any count.
 */
for (const scenario of [
  { name: "full", expectDefaultPills: true },
  { name: "many-industries", expectDefaultPills: false },
]) {
  test.describe(`home industries rail, scenario ${scenario.name}`, () => {
    test.describe.configure({ mode: "serial" });
    test.use({ reducedMotion: "no-preference" });

    test.beforeAll(async () => {
      if (scenario.name === "full") await stubAdmin("/__reset", {});
      else await useScenario(scenario.name);
      await startServer();
    });
    test.afterAll(async () => {
      await stopServer();
      await stubAdmin("/__reset", {});
    });

    const railOf = (page: import("@playwright/test").Page) => page.locator('main ul:has(> li > a[href*="industries#"])');

    for (const locale of locales) {
      test(`${locale} @1440: open card is never squeezed and nothing is clipped`, async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.goto(`/${locale}`, { timeout: 45_000 });
        await waitForHydration(page);
        const rail = railOf(page);
        await expect(rail).toHaveCount(1);
        await scrollElementTo(page, rail, 200);
        const cards = rail.locator("> li");
        const n = await cards.count();
        expect(n).toBeGreaterThanOrEqual(6);
        if (scenario.name === "many-industries") expect(n).toBeGreaterThanOrEqual(8);

        // Check a middle, the last and finally the first card as the open one (the open card's own
        // link navigates, so the card that starts open is visited last, when it is closed).
        for (const index of [Math.floor(n / 2), n - 1, 0]) {
          await cards.nth(index).locator("a").click();
          await expect
            .poll(async () => Math.round((await cards.nth(index).boundingBox())!.width), { timeout: 5000 })
            .toBeGreaterThanOrEqual(487);
          await page.waitForTimeout(900); // let the spring finish; the settled geometry is what is asserted
          const geo = await rail.evaluate((ul, openIndex) => {
            const r = ul.getBoundingClientRect();
            const lis = [...ul.children] as HTMLElement[];
            const open = lis[openIndex].getBoundingClientRect();
            const text = [...lis[openIndex].querySelectorAll("span")]
              .filter((s) => s.children.length === 0 && s.textContent?.trim())
              .map((s) => s.getBoundingClientRect());
            return {
              rail: { left: r.left, right: r.right },
              open: { left: open.left, right: open.right, width: open.width },
              closed: lis.filter((_, i) => i !== openIndex).map((l) => Math.round(l.getBoundingClientRect().width)),
              text: text.map((t) => ({ left: t.left, right: t.right })),
              scrolls: ul.scrollWidth > ul.clientWidth + 1,
            };
          }, index);
          expect(Math.round(geo.open.width)).toBeGreaterThanOrEqual(487); // approved open width (488 at 7 records)
          for (const w of geo.closed) expect(w).toBeGreaterThanOrEqual(55); // legible pill
          if (scenario.expectDefaultPills) for (const w of geo.closed) expect(w).toBe(108); // approved geometry untouched
          if (!geo.scrolls) {
            expect(geo.open.left).toBeGreaterThanOrEqual(geo.rail.left - 1);
            expect(geo.open.right).toBeLessThanOrEqual(geo.rail.right + 1);
          }
          // Title, description and the explore link all sit inside the open card.
          expect(geo.text.length).toBeGreaterThanOrEqual(2);
          for (const t of geo.text) {
            expect(t.left).toBeGreaterThanOrEqual(geo.open.left - 1);
            expect(t.right).toBeLessThanOrEqual(geo.open.right + 1);
          }
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      });

      test(`${locale} @390: the stacked rail is unchanged and does not overflow`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 900 });
        await page.goto(`/${locale}`, { timeout: 45_000 });
        await waitForHydration(page);
        const rail = railOf(page);
        await scrollElementTo(page, rail, 100);
        const widths = await rail.locator("> li").evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)));
        for (const w of widths) expect(w).toBeGreaterThan(300);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      });
    }
  });
}

/**
 * Home Settings (hero, stats, section headings) against each CMS state, on its
 * own server and a cold data cache. The hero section reports what it got in
 * `data-home-settings`: `ok` (content), `empty` (the CMS answered with none)
 * or `error` (the CMS failed). In every state the page still renders, nothing
 * static replaces the missing CMS fields, and the CMS-free sections are untouched.
 */
const HOME_FIXTURE_COPY = { lead: "Customer operations built and managed in", accent: "Oman." };
function homeSettingsScenario(name: string, expected: "ok" | "empty" | "error") {
  test.describe(`home settings, scenario ${name}`, () => {
    test.describe.configure({ mode: "serial" });
    test.beforeAll(async () => {
      await useScenario(name);
      await startServer();
    });
    test.afterAll(async () => {
      await stopServer();
      await stubAdmin("/__reset", {});
    });

    for (const locale of locales) {
      test(`${locale}: hero is ${expected}, fresh CMS read, no static content, no client refetch`, async ({ page, request, consoleErrors }) => {
        const res = await request.get(`/${locale}`, { timeout: 45_000 });
        expect(res.status()).toBe(200);
        const html = await res.text();
        const asks = await stubOps("HomeSettings");
        expect(asks.length).toBeGreaterThan(0);
        for (const ask of asks) expect(ask.scenario).toBe(name);
        if (expected === "ok") expect(asks).toHaveLength(1); // hero, headings and Partners share one read

        expect(html).toContain(`data-home-settings="${expected}"`);
        if (expected === "ok") {
          expect(h1Text(html)).toContain(locale === "en" ? HOME_FIXTURE_COPY.lead : "عمليات عملاء");
        } else {
          // Owner direction 2026-12-01: every missing field takes the approved fallback
          // (locales HomeV1.fallback + the approved photo). The stats rail has no
          // fallback (figures await approval) and nothing approval-gated appears.
          expect(html).toMatch(/<section[^>]*data-home-settings/);
          expect(h1Text(html)).toContain(locale === "en" ? "Customer operations built and managed in" : "عمليات عملاء تُبنى وتُدار في");
          expect(html).toContain("hero-workshop.webp");
          expect(html).not.toContain("Part of Omantel group");
          expect(html).not.toContain(locale === "en" ? "Omani agents ready to assist you" : "موظف جاهز لمساعدتك");
        }

        const cmsRequests = trackRequests(page, isCmsRequest);
        await page.goto(`/${locale}`, { timeout: 45_000 });
        await waitForHydration(page);
        await expect(page.locator("main > section").first()).toHaveAttribute("data-home-settings", expected);
        expect(consoleErrors).toEqual([]);
        expect(cmsRequests).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      });
    }
  });
}
homeSettingsScenario("ok", "ok");
homeSettingsScenario("empty", "empty");
homeSettingsScenario("null-acf", "empty");
homeSettingsScenario("partial", "empty");
homeSettingsScenario("graphql-error", "error");
homeSettingsScenario("malformed-shape", "error");
homeSettingsScenario("http-error", "error");

/**
 * About page (nine business sections) against each CMS state, on its own server
 * and a cold data cache. `<main>` reports what it got in `data-about-page`:
 * `ok` (content), `empty` (the CMS answered with none) or `error` (the CMS
 * failed). In every state the page still renders its frames and decoration,
 * nothing static replaces the missing CMS fields, and Company documents (their
 * own read) are untouched by this loader.
 */
function aboutPageScenario(name: string, expected: "ok" | "empty" | "error") {
  test.describe(`about page, scenario ${name}`, () => {
    test.describe.configure({ mode: "serial" });
    test.beforeAll(async () => {
      await useScenario(name);
      await startServer();
    });
    test.afterAll(async () => {
      await stopServer();
      await stubAdmin("/__reset", {});
    });

    for (const locale of locales) {
      test(`${locale}: about page is ${expected}, one fresh CMS read, approved fallback for missing fields, no client refetch`, async ({ page, request, consoleErrors }) => {
        const fixture = aboutFixture(locale);
        const res = await request.get(`/${locale}/about`, { timeout: 45_000 });
        expect(res.status()).toBe(200);
        const html = await res.text();
        const asks = await stubOps("AboutPage");
        expect(asks.length).toBeGreaterThan(0);
        for (const ask of asks) expect(ask.scenario).toBe(name);
        if (expected === "ok") expect(asks).toHaveLength(1); // metadata and sections share one read

        expect(html).toMatch(new RegExp(`<main[^>]*data-about-page="${expected}"`));
        const cmsStrings = [fixture.hero.title!, fixture.hero.description!, fixture.whoWeAre.heading!, fixture.credentials.heading!, fixture.leadership.members![0].name!];
        if (expected === "ok") {
          expect(h1Text(html)).toBe(fixture.hero.title);
          for (const text of cmsStrings) expect(html).toContain(text.replace(/&/g, "&amp;"));
        } else {
          // Owner direction 2026-12-01: missing fields take the approved fallback
          // (locales AboutPage.fallback). Approval-gated content never appears: the
          // Omantel descriptor, Scale, Leadership (names, portraits).
          expect(html).toContain('data-testid="about-hero-overlay"');
          expect(h1Text(html)).toBe(messages[locale].AboutPage.fallback.hero.title);
          for (const text of [fixture.scale.heading!, fixture.leadership.members![0].name!, "Khalifa Al Abri", "Yousuf Al Harthy"]) {
            expect(html).not.toContain(text);
          }
          void cmsStrings;
          // The fixed UI labels are still there (they are not CMS fields).
          expect(html).toContain(messages[locale].AboutPage.whoWeAre.eyebrow);
        }

        const cmsRequests = trackRequests(page, isCmsRequest);
        await page.goto(`/${locale}/about`, { timeout: 45_000 });
        await waitForHydration(page);
        await expect(page.locator("main")).toHaveAttribute("data-about-page", expected);
        expect(consoleErrors).toEqual([]);
        // No GraphQL read from the browser. (The hero video is CMS-hosted media the browser may fetch itself.)
        expect(cmsRequests.filter((url) => !url.includes("/stub-media/"))).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      });
    }
  });
}
aboutPageScenario("ok", "ok");
aboutPageScenario("empty", "empty");
aboutPageScenario("null-acf", "empty");
aboutPageScenario("partial", "empty");
aboutPageScenario("graphql-error", "error");
aboutPageScenario("malformed-shape", "error");
aboutPageScenario("http-error", "error");

/**
 * Careers page editorial sections against each CMS state, on their own server and
 * a cold data cache. `<main>` reports what it got in `data-careers-page`: `ok`
 * (content), `empty` (the CMS answered with none) or `error` (the CMS failed). In
 * every state the page still renders its frames and decoration, nothing static
 * replaces the missing CMS fields, and the vacancies table (its own read) is a
 * separate concern.
 */
const h3Texts = (html: string) =>
  [...html.matchAll(/<h3[^>]*>([^<]*)<\/h3>/g)].map((m) => m[1].replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&"));

function careersPageScenario(name: string, expected: "ok" | "empty" | "error") {
  test.describe(`careers page, scenario ${name}`, () => {
    test.describe.configure({ mode: "serial" });
    test.beforeAll(async () => {
      await useScenario(name);
      await startServer();
    });
    test.afterAll(async () => {
      await stopServer();
      await stubAdmin("/__reset", {});
    });

    for (const locale of locales) {
      test(`${locale}: careers page is ${expected}, one fresh CMS read, approved fallback for missing fields, no client refetch`, async ({ page, request, consoleErrors }) => {
        const fixture = careersFixture(locale);
        const res = await request.get(`/${locale}/careers`, { timeout: 45_000 });
        expect(res.status()).toBe(200);
        const html = await res.text();
        const asks = await stubOps("CareersPage");
        expect(asks.length).toBeGreaterThan(0);
        for (const ask of asks) expect(ask.scenario).toBe(name);
        if (expected === "ok") expect(asks).toHaveLength(1); // metadata and sections share one read

        expect(html).toMatch(new RegExp(`<main[^>]*data-careers-page="${expected}"`));
        const cmsStrings = [
          fixture.hero.title,
          fixture.hero.description,
          fixture.capability.heading,
          fixture.whyJoin.heading,
          fixture.whyJoin.benefits[0].benefitTitle,
          fixture.traits.heading,
          fixture.traits.items[0].title,
        ];
        if (expected === "ok") {
          expect(h1Text(html)).toBe(fixture.hero.title);
          for (const text of cmsStrings) expect(html).toContain(text.replace(/&/g, "&amp;"));
          expect(h3Texts(html)).toContain(fixture.closingCta.heading);
        } else {
          // Owner direction 2026-12-01: missing fields take the approved fallback
          // (locales CareersPage.fallback); the Capability band (figures await HR /
          // MarCom approval) is omitted instead of shown empty.
          const fb = messages[locale].CareersPage.fallback;
          expect(html).toContain('data-testid="careers-hero-image"');
          expect(h1Text(html)).toBe(fb.hero.title);
          expect(h3Texts(html)).toContain(fb.closingCta.heading);
          expect(html).not.toContain(fixture.capability.heading.replace(/&/g, "&amp;"));
          expect(html).toContain(messages[locale].CareersPage.hero.cta.label);
          void cmsStrings;
        }

        const cmsRequests = trackRequests(page, isCmsRequest);
        await page.goto(`/${locale}/careers`, { timeout: 45_000 });
        await waitForHydration(page);
        await expect(page.locator("main")).toHaveAttribute("data-careers-page", expected);
        expect(consoleErrors).toEqual([]);
        // No GraphQL read from the browser. (CMS-hosted media the browser may fetch itself.)
        expect(cmsRequests.filter((url) => !url.includes("/stub-media/"))).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      });
    }
  });
}
careersPageScenario("ok", "ok");
careersPageScenario("empty", "empty");
careersPageScenario("null-acf", "empty");
careersPageScenario("partial", "empty");
careersPageScenario("graphql-error", "error");
careersPageScenario("malformed-shape", "error");
careersPageScenario("http-error", "error");
