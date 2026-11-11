# Industries — CMS handoff (Slice 6)

Verified read-only against `https://cms.infoline.om/graphql` on 2026-11-11. No data was written.

## What is connected
`/[locale]/industries` reads the `industries` listing (`getIndustries`, `lib/industries.ts`) and the Industries hub
(`getHubs(locale).industries`). Locale is the WPML `language` filter; Arabic is never filled from English.
CMS order is kept (the type has no order field, so the CMS default, newest first). Empty or invalid parts are
omitted, never replaced by static copy. Failure and "no records" show a status line, never static sectors.

| Design element | CMS source | Notes |
|---|---|---|
| Sector card title | `title` | |
| Card number `01…` | position in CMS order | not a CMS field |
| Card summary paragraph | `industryCoreContent.industryIntro` | label "what we run here" stays in the locale files (UI label) |
| Card tags | `industryCoreContent.procurementItems[].itemTitle` | matches the approved tags (e.g. BFSI: Data privacy, Regulated processes…). `itemDescription` has no slot in the design |
| Card photo | `featuredImage` (378x458), else the record's own `heroImage` | `heroImage` is a 183x148 placeholder on every EN record; `featuredImage` is the design-sized photo. Alt = media alt, else title |
| Card button | `ctaLabel` + `ctaUrl` | both required and a public destination (see "Incorrect CTA URLs") |
| Hero paragraph | hub `hubIntro` | omitted when empty |
| Sectors section title | hub `hubHeading` | replaces the static "Six sector groups" (a hardcoded count) |
| Hero index | the same records (number + title, `#sec-<slug>`) | |
| Closing CTA band | hub `ctaHeading` / `ctaDescription` / `ctaLabel` / `ctaUrl` | band omitted without a heading; button without label + valid URL |
| Clients ticker | existing `clients` integration (unchanged) | only the reduced-motion presentation changed |

Anchor ids are the CMS slug (`#sec-<slug>`), decoded for Arabic.

## Design impact of the current CMS (what the page loses today)
- **Hero paragraph is absent on both locales** (hub `hubIntro` is empty in EN and AR).
- **Sectors title** is `BBB` in EN (test value) and absent in AR.
- **Closing CTA band is absent on both locales** (hub CTA fields all empty).
- **Card headline** (the bold line under the title) is omitted: no field exists.
- **Card button**: every current `ctaUrl` points at the CMS host, so no button renders (see below).
- Arabic cards use their own `heroImage` (`images.png`, 500x613, not an industry photo) because they have no featured image.

## Backend contract gaps
1. **Card headline** (e.g. "High-volume service needs an operating model that holds under pressure"): no field.
   `proofPoint` ("[PROOF POINT: one line]") is a proof line, not verified as the headline, so it is not mapped.
2. **Sector icon** (`/assets/solutions/s*.svg`): no field. The Industries page does not render it; the Home
   industries grid still reads the static list (see below).
3. **Explicit order**: no `menuOrder`/order field on `Industry`. Design numbering (01 Telecom …) is positional.
4. **Hub headline lead/accent split**: `hubHeading` is one string; the hero h1 is two typographic segments, so the
   hero headline stays in the locale files.
5. **Page-level FAQ** ("Questions buyers usually ask") and the **"How does CX differ by industry?" block** have no
   contract. `securityFaqs` is a per-industry security FAQ (verified: "Where is our data stored…"), not the page
   FAQ, and is not used. These two sections remain static (not CMS-managed).
6. **Proof metrics** (`proofMetric`/`proofPoint`) and `sectorServices` / `procurementItems.itemDescription` exist but
   have no slot in the approved cards; unused.
7. **Hero primary CTA** ("Talk to an expert" → /contact) is site chrome in the locale files; no field.
8. **Industry detail route**: the CMS `uri` is `/industry/<slug>/`; the frontend has no such page, so the card
   cannot link to the CMS record. Cards use `ctaUrl` only.

## Content Team outstanding items
**English (7 published)**
- `Banking Insurance & Fintech 2` (id 10020) is a duplicate/test of id 9603 (same intro and tags). It renders as a
  seventh card; unpublish or delete it.
- All `proofMetric` / `proofPoint` hold unfilled templates (`[PROOF METRIC]`, `[PROOF POINT: one line]`); treated as empty.
- `procurementItems`: 2 of 5 items on BFSI/Real estate/Logistics have no description; Utilities has 4 items
  (the static design has metrics here, `SLA 68% → 94%`…). Confirm the intended tags.
- All `heroImage` are the same 183x148 placeholder; `featuredImage` alt text is empty on every record.
- Hub: `hubHeading` = `BBB`; `hubIntro` and every CTA field empty.
- `ctaUrl` values (see next section).

**Arabic (3 published; EN has 7)**
- Missing Arabic records: Utilities, Logistics, Real estate, and the 7th record. Only Healthcare, Telecom and
  Government exist. The Arabic page therefore shows 3 sectors (the design shows 6).
- `الرعاية الصحية` (healthcare, id 9657) is WPML-linked to the English **Banking** record (id 9603) and has no
  English Healthcare counterpart; the Arabic set (Healthcare, Telecom, Government) does not match the English
  six groups. Decide the sector list, then fix the translation links.
- No Arabic featured image on any record; `heroImage` is a generic placeholder.
- Hub Arabic group (`industriesHubAr`) is entirely empty.
- Arabic `tags` (procurement titles) are 3 items each; confirm.

**Incorrect CTA URLs (all 10 records)**
All card `ctaUrl` values are absolute URLs on the CMS host (`https://cms.infoline.om/…`, e.g.
`…/industry/banking-insurance-fintech/` on five records, `https://cms.infoline.om/` on the rest). The CMS host is
the headless back end, so the frontend deliberately renders **no button** for them. Enter public site paths
(e.g. `/contact`) and the buttons appear with no code change.

## Related, not changed in this slice
- **Home industries grid** (`components/sections/home/industries.tsx`) still reads the static
  `IndustriesPage.sectors.items` (kept for it) and links to `/industries#sec-<static id>` (`telecom`, `government`…).
  CMS anchors are slugs (`telecom-technology`…), so those hash links no longer land on a card (the page just opens at
  the top). Connecting that grid to the CMS (and its id mapping) is a separate Home task.
- Test `Industry` by-URI query (`INDUSTRY_BY_URI`) is untouched; no detail page consumes it yet.
- Reduced-motion logo ticker (Slice 4/5 open point): resolved. With reduced motion the ticker is replaced by the
  single logo set wrapped over as many rows as needed, centred, unclipped and fully exposed to assistive technology.
  Designer confirmation of this presentation is still welcome.

## Remaining accessibility notes
- The card photo's alt text is the title when the CMS media has no alt (all current records).
- New Arabic UI strings (`IndustriesPage.states.*`) were written by analogy with `CaseStudiesPage.states.*` and
  need a native review.
