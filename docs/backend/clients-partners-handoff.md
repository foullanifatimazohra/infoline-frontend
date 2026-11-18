# Clients & Partners — CMS handoff (Slice 13)

Source: `https://cms.infoline.om/graphql`, read-only queries on 2026-11-18. Nothing was written to the CMS.
Updated in Slice 14 (2026-11-18): partners without a valid row are no longer placed anywhere, and the reduced-motion presentation was corrected (see the two sections at the end).

## Contract the frontend now uses

One list, `clients(first: 100, where: { language, orderby: [{ field: MENU_ORDER, order: ASC }] })`.

| Field | Type (verified) | Use |
|---|---|---|
| `clientDetails.clientType` | `[String]` | `client` or `partner` (lowercased, trimmed). Empty means unclassified: the record is shown nowhere. |
| `clientDetails.row` | `[String]` | Partners only. `1` or `2` (also accepts `Row 1`, `row-2`). |
| `menuOrder` | `Int` (null when unset, treated as 0) | Display order; ties keep the order the CMS returns. |
| `featuredImage.node` | `sourceUrl`, `altText` | Logo. |
| `title` | String | Name, and alt text when the media alt is empty. |
| `translations` | Polylang links | Arabic record without media uses the **linked** English media. Never matched by name. |

`ClientDetails` exposes `clientType` and `row` as plain `[String]`. The introspection has **no enum** (re-checked 2026-11-18: the only enum in the schema near these types is `ClientIdType`), so the allowed values are not machine-verified. The row values `1`/`2` are a **documented assumption, still unconfirmed**: the Backend contract file (`Infoline_CMS_Update_2026-11-15.md`) is not in this repository and the live CMS still has no partner records or `row` values to observe. Confirm them with the Backend Developer.

## Live state (EN 18 records, AR 2 records)

- All 18 EN records are `clientType = ["client"]`. **No record is a partner.** `row` is null everywhere and `menuOrder` is null everywhere.
- `translations` is empty on every EN and AR record. No Polylang links exist.
- Both AR records (9672 سونت, 9673 سونكس) have no featured image, and with no link there is no media to fall back on, so Arabic Clients is empty today.

## What the Content Team must do

1. **Mark partners.** Set `clientType = partner` on the 17 records that belong in the Partners band. These are the logos of the approved Figma frame (formerly hard-coded); the Content Team decides the real classification, the frontend never infers it from names: Dubai Technologies, Salesforce, Konnect Insights, Elevatus, Locuz, Microsoft, NCircle, CX Republic, aspect, Dion, In10s, Fluentgrid, EMC, SAP, Tech Mahindra, Symantec, Avaya.
   - Existing client records (e.g. Dubai Technologies, Dion, Avaya, Aspect, CX, konnect-Insights.) are currently classified `client`. If they are partners, change the type. If a company is both, tick both: it will then appear in both sections.
   - The 17 logos in `public/assets/partners/` are repo-only files. The CMS needs a record with a featured image for each. The frontend no longer reads that folder.
2. **Assign rows (required).** A partner without a valid row is **not shown** (see below). Figma layout: row 1 = Dubai Technologies, Salesforce, Konnect Insights, Elevatus, Locuz, Microsoft, NCircle, CX Republic (8). Row 2 = aspect, Dion, In10s, Fluentgrid, EMC, SAP, Tech Mahindra, Symantec, Avaya (9).
3. **Set `menuOrder`.** Use 10, 20, 30... within each row (and for Clients) so inserting is easy. Order inside a row follows `menuOrder`. Creation date is not used.
4. **Arabic.** For each Arabic record: add a featured image **or** link it to its English record in Polylang. Arabic partners with neither are skipped. The English media is used only through that link.
5. **Logo quality.** Provide transparent PNG/SVG, roughly 2:1 aspect, readable at 86x44 px. Fill the media **Alt text** (otherwise the record title is used).
6. **Duplicates.** `Asyad` is entered three times (records 9713, 9727, 9729). Confirm this is intended or remove extras. The frontend only collapses same-record or same-logo-and-name duplicates, so identical logos with the same name are shown once.

## Behaviour when content is incomplete

| Situation | Result |
|---|---|
| No partners classified (today) | Partners band keeps its dark background, glow and CMS heading. Both marquee rows are omitted. **No static logos.** The Clients section is unaffected. |
| CMS unavailable | Same visual as above (`data-partners-status="error"` on the section distinguishes it for diagnostics). Whether the failure is cached follows the existing Clients error handling (unchanged). |
| Only one row populated | Only that row renders, with its approved direction (row 1 left, row 2 right). |
| Partner with missing/invalid `row` | **Not shown anywhere** (Slice 14; was: balanced into the shorter row). The frontend never infers editorial placement. Each such record is logged once per server process as `[cms] Partner "<name>" (id <id>) has no valid row (expected 1 or 2); not shown. Content Team: set the partner row.` The Content Team must set the row. |
| Partner without media (and no Polylang link for AR) | Skipped. Never a broken image. |
| Fewer or more than 8/9 logos | Layout and pill size are unchanged. The group repeats enough times to fill 4344 px, and the cycle is 5 s per logo up to the approved 40 s, so the speed stays constant. |

## Visible effect of the empty state

Today the live homepage Partners band shows only the dark section, glow and heading and no logo rows. That is intentional (no hidden static fallback) and ends once partners are classified.

## Visual regression evidence (Slice 13)

`tests/visual/home-partners-clients.spec.ts`, same stub fixtures, new build vs the previous commit (`2e09116`, built in a separate worktree):

| Check | Previous commit | This slice | Class |
|---|---|---|---|
| Clients G4 logo count (expected 10, got 1) and its Gate B | fail | fail | Existing: fixture has 1 client. |
| Partners P1 height 588 vs 643, PB.size 589 vs 643 | fail | fail | Existing (D4). |
| Partners R3 reduced motion, visible 12/17, 6/17, 4/17 at 1440/768/390 | fail | fail, same numbers | Existing (D7). |
| Marquee motion, edge coverage, RTL/overflow/CLS, 14 other tests | pass | pass | No regression. |

Result: 7 failures in both, with identical messages. No new regression.

Fixture note: the partner fixtures need a distinct media file name each. R3 counts "unique partners" by file name, and with one shared name it passed with 1/1 and hid D7.

Not compared: Gate B pixel diff for partner logos. The stub serves a 1px placeholder, so only geometry is comparable. Real logo rendering needs real CMS media.

## Slice 14 corrections

### Unassigned partner rows (Content Team issue)
Before: a partner with a missing or invalid `row` joined the shorter row. That placed records editorially without anyone deciding it, so it was removed. Now only `1`/`2` (also `Row 1`, `row-2`) place a partner; everything else is omitted and reported (server log, once per record). Correctly assigned records keep their row, `menuOrder` order and layout. Live today: no partner records exist, so nothing is currently affected. **Content Team: after classifying partners, check that every partner has row 1 or 2; one that is missing from the band is missing its row (or its media).**

### Reduced-motion visibility (Home Partners band) — real defect, fixed
The visual test R3 (`Partners visually accessible with motion off`, 12/17, 6/17, 4/17 visible at 1440/768/390) was **not a test limitation**. With `prefers-reduced-motion` the animation stopped but the track stayed one `max-content` line inside an `overflow: hidden`, edge-masked strip, so every logo beyond the viewport edge was unreachable for sighted users. Fix (CSS only, inside the existing reduced-motion block in `components/sections/home/partners.tsx`): the track wraps (`flex-wrap`, centred, 12 px row gap), the edge mask is removed and the aria-hidden repeat copies are hidden, leaving the single real set with every logo visible and exposed to assistive technology. Normal motion (marquee, 40 s cycle, hover pause, edge fade, row directions) is untouched; the rows stay `dir="ltr"` so RTL does not reorder them. The pill size and the section's dark band are unchanged. Designer confirmation of the wrapped presentation (same as the Clients ticker) is still welcome.
