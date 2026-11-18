# Home Settings CMS handoff (Slice 10)

Branch `feature/home-2-redesign`. Contract verified read-only against `https://cms.infoline.om/graphql` on 2026-11-18 (introspection plus one query). All fields are **currently empty** (every leaf `null`, `stats` and `statsAr` `null`). Supersedes the Hero, stats and section-heading rows of [home-cms-handoff.md](home-cms-handoff.md).

## What the frontend reads

Root `homeSettings`: English group `homePage`, Arabic group `homePageAr`. Arabic groups carry the `Ar` suffix (`heroAr`, `statsAr`, `clientsSectionAr`, `whatWeDoSectionAr`, `industriesSectionAr`, `partnersSectionAr`). Query: `HOME_SETTINGS` in `lib/wp/queries.ts`; fetcher `getHomeSettings` in `lib/wp/api.ts`; mapping, validation and error handling in `lib/home-settings.ts`.

Rules the frontend applies (no static fallback for any of these fields):

- Each language reads only its own group. **Arabic never borrows English text or the English image.** An unfilled Arabic field simply does not render.
- A field the CMS leaves empty (or whitespace) is omitted; the rest of the section still renders.
- CMS failure (HTTP/GraphQL/timeout/malformed) and "nothing entered" both render without the missing content. They stay distinguishable in the HTML: the Hero section carries `data-home-settings="ok | empty | error"`.
- Why Trust, What Changes and Three Ways are not part of this contract (PM-04) and are unchanged.

## What the Content Team must enter (Options page "Home Settings")

Enter every item in **both** groups (`homePage` and `homePageAr`).

### Hero

| Field | Notes |
|-------|-------|
| `headlineLead` | First part of the headline (white). |
| `headlineAccent` | Second part, shown in brand blue after the lead. Either part may be left empty; the headline is omitted only when both are. |
| `description` | One short paragraph under the headline. |
| `image` | Full-bleed background photo. Shown cover-fitted at 100% of the Hero (794px tall at 1440 wide, about 1.8:1) with the focal point at 70% from the start edge, under a dark wash on the text side. Upload a landscape photo whose subject sits on the end side of the frame. **The Arabic group needs its own image**; it is not copied from English. |
| `imageAlt` | Alt text in the page language. If empty, the media item's alt text is used; if both are empty the image is treated as decorative. |
| `primaryLabel` + `primaryUrl` | Primary button. **Both** are required: a label without a URL (or the reverse) hides the button. |
| `secondaryLabel` + `secondaryUrl` | Secondary (outline) button, same rule. |

Accepted CTA destinations: a site path (`/contact`; a leading `/en` or `/ar` is stripped and the page language is applied), `#anchor`, an `https://` link, `mailto:` or `tel:`. Links on the CMS or site host are treated as site paths. These are rejected and the button is hidden: `javascript:`, `//host`, `ftp:`, a bare `#`, text without a scheme, and WordPress-internal paths (`/wp-admin`, `/wp-content`, ...).

### Stats rail (repeater `stats` / `statsAr`)

| Field | Notes |
|-------|-------|
| `value` | The figure, e.g. `22`, `400+`, `6M+`. Animated as a counter, so keep it a number with an optional `+` / `M` / `K` style suffix. |
| `unit` | Optional, shown small after the figure (e.g. `yrs`). |
| `label` | One short sentence under the figure. |

- A row needs both `value` and `label`; otherwise it is dropped.
- The design has **four** columns on desktop (two on mobile). Enter exactly four rows; a fifth wraps onto a second row, which is not in the Figma design.
- Figures must be **verified company statistics** entered by hand. The frontend does not compute them from record counts. The four figures that used to be hard-coded (22 yrs, 68 clients, 400+ agents, 6M+ transactions) were never verified and are not carried over.

### Section headings

Enter `eyebrow`, `title` and `description` for each; any may be left empty and is then omitted.

| Group | Section | Notes |
|-------|---------|-------|
| `clientsSection` / `clientsSectionAr` | Clients | Section still appears only if client logos exist. |
| `whatWeDoSection` / `whatWeDoSectionAr` | What we do | Do not state a count ("Eight capabilities") unless it matches the number of published Solutions per language (Arabic has 3). |
| `industriesSection` / `industriesSectionAr` | Industries | The "Explore sector" link label stays static UI copy. |
| `partnersSection` / `partnersSectionAr` | Partners | Heading only; see gaps below. |

## Temporary presentation behavior (explicit)

Until the Content Team fills the fields, the Home page shows:

1. **Hero**: the dark Hero frame (ink background, light washes, full height) with **no headline, photo, buttons or stats rail**. The section is kept so the layout and scroll position do not change when content arrives. Without a photo the background is plain ink. This is intentional (no hidden static copy) and will look unfinished on a deployment built from this branch until content is entered. The deployed Personal Preview is not affected.
2. **Clients / What we do / Industries / Partners**: records still render (logos, Solutions, Industries, partner logos from CMS since Slice 13) but **without** the eyebrow/title/description block.

## Remaining Backend gaps

1. **Partners logos: wired in Slice 13 (see `clients-partners-handoff.md`); no partner records exist yet (Content Team item).** The text below is the Slice 10 finding, kept for history. This corrects the earlier "Backend-blocked" wording. Verified read-only on 2026-11-18: `Client.clientDetails.clientType` (list of String), `Client.clientDetails.row` (list of String), `Client.menuOrder` (Int) and `orderby: MENU_ORDER` all exist. Live data: 18 English clients, every one `clientType: ["client"]`, none with a `row`, none with a `menuOrder`; 2 Arabic clients, also `["client"]`, without logos. So no record is classified as a partner. The Partners rows are still the 17 static files in `components/sections/home/partners.tsx` because Slice 10 did not wire them; wiring (filter partners, order by `menuOrder`, split by `row`) is a separate frontend slice. The select choices of `clientType`/`row` cannot be listed by introspection, so the exact `partner` and row values must be confirmed with Backend before wiring. The frontend must not reclassify names such as Dion or Avaya; the Content Team sets `clientType`.
2. **Why Trust, What Changes, Three Ways**: no contract until PM-04.
3. **CORS on `/wp-content/uploads/`** (previous finding) still affects mask-rendered icons on `/solutions`. Not part of this slice. The Hero photo is loaded through the image optimizer and is not affected.
4. No hard limit on the `stats` repeater (see above); consider capping it at four in ACF.
5. Optional: a per-language "decorative image" switch is not needed, but a required-field rule on `imageAlt` when `image` is set would avoid empty alt text.

## Verification

Run with isolated CMS fixtures only (`tests/support/cms-stub`); nothing was written to Production. Fixture content for Home Settings is synthetic test data (`HOME_SETTINGS_FIXTURE`), not Production content.

- Unit: `tests/unit/wp/home-settings.test.ts` (mapping, EN/AR separation, missing fields, CTA validation, CMS failures, dynamic updates), `tests/unit/components/home-hero-cms.test.tsx`, `tests/unit/components/home-cms-sections.test.tsx`, `tests/unit/components/partners.test.tsx`.
- Browser: `tests/e2e/home/home-settings.spec.ts` (EN/AR, 1440 and 390, both motion preferences, RTL, overflow, console errors) and the "home settings" scenarios in `tests/e2e/cms/cms-scenarios.spec.ts` (ok, empty, null-acf, partial, graphql-error, malformed-shape, http-error).
