# Homepage CMS handoff (Slice 9)

> **Update, Slice 10 (2026-11-18):** Hero copy/image/CTAs, the stats rail and the Clients / What we do / Industries / Partners headings are now CMS-managed through `homeSettings`. See [home-settings-handoff.md](home-settings-handoff.md). Rows 1, 1b and the section-copy row below are superseded; Why Trust, What Changes and Three Ways are unchanged. Partners logos: the `clientType`/`row`/`menuOrder` contract is live but unwired and no partner records exist yet (see the handoff above), so the Partners row below is no longer Backend-blocked.

Verified read-only against `https://cms.infoline.om/graphql` on 2026-11-11. Branch `feature/home-2-redesign`.

## Integration coverage per mounted Homepage section

| # | Section | Status | Source |
|---|---------|--------|--------|
| 1 | Hero (headline, copy, CTAs, photo) | **Backend-blocked** | none; stays in `locales/*.json` `HomeV1.hero` |
| 1b | Hero stats rail (22 yrs, 68, 400+, 6M+) | **Backend-blocked** | none; static, unverified figures |
| 2 | Clients logos | **CMS** (slice 4) | `clients` |
| 3 | Why Trust | Static editorial copy, no contract | `HomeV1.whyTrust` |
| 4 | What we do (capability cards) | **CMS** | `solutions` (title, `heroSupportingDescription`, icon, slug anchor) |
| 5 | Industries rail | **CMS** | `industries` (title, `industryIntro`, featured image, slug anchor) |
| 6 | What changes | Static editorial copy, no contract | `HomeV1.whatChanges` |
| 7 | Partners | **CMS-wired (Slice 13)**, no partner records yet | Clients classified `partner` (`clientDetails.clientType`/`row`, `menuOrder`); see `clients-partners-handoff.md` |
| 8 | Three ways | Static editorial copy, no contract | `HomeV1.threeWays` |
| - | Section eyebrow / title / description of 2, 4, 5 | Static UI copy | no Homepage options page |

Sections 4 and 5 reuse `toServices` / `toSectors`, so record counts, order and anchors are identical to `/solutions` (`#cat-<slug>`) and `/industries` (`#sec-<slug>`). If the CMS has no records or fails, the section is omitted; there is no static fallback.

## Missing Backend contracts

No Homepage options page, page record or stats field exists (`pages` holds only Terms, Privacy, Sample Page; the only `SiteGlobal` fields are contact, tagline, header CTA, social). Needed, owner Backend (ACF options page "Home Settings", EN + AR groups, same pattern as the hubs):

- **Hero**: `heroHeadlineLead` (text), `heroHeadlineAccent` (text), `heroDescription` (textarea), `heroImage` (image), `heroImageAlt` (text), `primaryCtaLabel`/`primaryCtaUrl`, `secondaryCtaLabel`/`secondaryCtaUrl` (text + url).
- **Company facts** (repeater, ordered, 4 rows in the design): `value` (text, e.g. "400+"), `unit` (text, optional, e.g. "yrs"), `label` (text). Content Team must supply verified figures; derived ones (years since 2004, client total) should be entered, not computed from record counts.
- **Section copy** (optional): eyebrow, title, description for Clients, What we do, Industries, Why Trust, What Changes, Partners, Three Ways. The "Eight capabilities" line in What we do is wrong whenever the CMS count is not 8 (Arabic currently has 3).
- **Partners**: `Client` has no classification. Needed: a `clientType` select (`client` | `partner`) or a separate `partners` post type, plus an explicit display order (`menu_order` or an ACF `displayOrder` number) and optional `row` (1/2) for the two-row marquee. Partner status must not be inferred from names.
- **Three ways / What changes / Why Trust**: no contract; decide whether they stay as developer-owned copy or move to the Home options page.

## Content Team items (found on live data)

- EN Industries has a test duplicate, "Banking Insurance & Fintech 2" (`banking-insurance-fintech-2`), which renders first on the Homepage rail and on `/industries`. Unpublish or merge it.
- All 8 EN solution summaries are the same sentence ("End-to-end operations, service level, quality, workforce and governance"); AR solution summaries are also English.
- AR: 3 solutions and 3 industries versus 8 and 7 in EN. AR solutions have no photo; AR industry cards use placeholder "DEMO" images; AR slugs are `*-2` machine slugs (`healthcare-2`, `telecom-2`).
- Industry cards with no photo render on the ink background (no placeholder).

## Backend finding affecting Solutions page icons

CMS media (`cms.infoline.om/wp-content/uploads/...`) is served with no `Access-Control-Allow-Origin`. CSS `mask-image` needs CORS, so the shared `Icon` component renders nothing for CMS icons (browser console: "blocked by CORS policy"). The Homepage renders CMS icons as images instead. `/solutions` (catalogue) still uses the mask and its icons are invisible in a cross-origin setup; either add CORS headers for `/wp-content/uploads/` or switch that page to an image (not changed in this slice).

## Frontend notes

- Rail width: at 1440px the Industries rail keeps the open card readable up to 7 records (open card 488px). 8 or more shrinks it below ~440px and the description clips; a design decision is needed if the Content Team expects more than 7 sectors on the Homepage.
