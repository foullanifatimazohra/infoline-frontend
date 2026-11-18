# Industries — CMS handoff (Slice 6, completed in Slice 14)

Verified read-only against `https://cms.infoline.om/graphql` on 2026-11-11 (Slice 6) and 2026-11-18 (Slice 14). No data was written.
Slice 14 integrates the contract the Backend delivered on 2026-11-15 (`Infoline_CMS_Update_2026-11-15.md`; not in this repository, so every field below was verified by introspection of the live schema).

## What is connected
`/[locale]/industries` reads the `industries` listing (`getIndustries`, `lib/industries.ts`) and the Industries hub
(`getHubs(locale).industries`). Locale is the Polylang `language` filter; Arabic is never filled from English (Arabic reads only `industriesHubAr`).
**Order is the Content Team's `menuOrder`**: `where: { language, orderby: { field: MENU_ORDER, order: ASC } }` through the shared
`ORDER_BY_MENU_ORDER` constant. Nothing re-sorts on the client, so the cards, hero index, `#sec-<slug>` anchors and the Homepage industries rail
always agree and there is no record-count assumption (the Home rail and page grow with the data). Empty or invalid parts are omitted, never
replaced by static copy. Failure and "no records" show a status line, never static sectors.

| Design element | CMS source | Notes |
|---|---|---|
| Sector card title | `title` | |
| Card number `01…` | position in the served order | not a CMS field |
| **Card headline** (bold line under the title) | `industryCoreContent.industryHeadline` | omitted when empty; `proofPoint` is **not** used |
| Card summary paragraph | `industryCoreContent.industryIntro` | label "what we run here" stays in the locale files |
| Card tags | `industryCoreContent.procurementItems[].itemTitle` | `itemDescription` has no slot in the design |
| Card photo | `featuredImage` (378x458), else the record's own `heroImage` | alt = media alt, else title |
| Card button | `ctaLabel` + `ctaUrl` | both required, public destination only |
| **Sector icon** | `industryCoreContent.sectorIcon` | shown in the white dot of the **Homepage** industries rail (colour mask: transparent monochrome PNG/SVG). The Industries page card has no icon slot in the approved design. Without a CMS icon the neutral building glyph stays: the bundled `/assets/home-1/industries/*.svg` icons and the slug-guessing map were retired |
| **Hero headline** (h1) | hub `hubHeadingLead` + `hubHeadingAccent` (AR: `hubHeadingLeadAr` / `hubHeadingAccentAr`) | two typographic segments, each dropped alone when empty; no h1 while both are empty; `<title>` uses the same values |
| Hero paragraph | hub `hubIntro` | omitted when empty; also the meta description |
| Sectors section title | hub `hubHeading` | unchanged (not the lead/accent pair) |
| **"How does CX differ by industry?"** | hub `differ`: `heading`, `description` (rendered); `items[{title, description}]` (mapped, **not rendered**, no approved slot) (AR: `differAr`) | block omitted when heading and description are both empty; each part alone is dropped when empty; item rows need both title and description |
| **FAQ** | hub `faq`: `heading`, `items[{question, answer}]` (AR: `faqAr`) | section omitted without a complete pair |
| Closing CTA band | hub `ctaHeading` / `ctaDescription` / `ctaLabel` / `ctaUrl` | band omitted without a heading; button without label + valid URL |
| Clients ticker | existing `clients` integration (unchanged) | |

Anchor ids are the CMS slug (`#sec-<slug>`), decoded for Arabic. Eyebrows ("CX / Industries", "Common questions", "Sectors we serve"), the index label and the hero "Talk to an expert" button are UI labels and stay in the locale files; the editorial hero headline, Differ copy and FAQ were **removed** from them.

### Design decisions to confirm with the designer
- **Lead/accent = hero h1.** The contract names the pair `hubHeadingLead/Accent` next to `hubHeading`. Slice 6 recorded that the hero h1 is the two-segment headline and `hubHeading` is the "Sectors" section title, so the pair feeds the h1. Confirm.
- **Differ items — decision (Slice 15, 2026-11-18): not rendered.** The approved Figma frame for "How does CX differ" has a heading and a paragraph only. `differ.items` (and `differAr.items`) are still fetched and mapped (`toDiffer`), but `components/sections/industries/differ.tsx` renders only the approved heading and description. The earlier minimal list was removed because it was not in the approved frame. A Differ whose CMS value has items but no heading and no description renders nothing (no empty panel). **Designer approval required** to add a list slot; once approved, only the render step needs adding (the data is ready).

## Live state (2026-11-18)
- EN 7 published industries (incl. the duplicate), AR 3. **`menuOrder` is null on every record**, so the served order is whatever WordPress returns for equal values.
- **`industryHeadline` and `sectorIcon` are empty on every record, EN and AR.** Card headlines are absent and the Home rail shows the neutral glyph today.
- **Hub `hubHeadingLead/Accent`, `differ`, `faq` are empty in both languages.** Today the Industries page shows no h1, no "How does CX differ" block and no FAQ. This is intended until the Content Team fills them.
- Hub: `hubHeading` = `BBB` (EN test value), AR empty; `hubIntro` and every CTA field empty (unchanged from Slice 6).

## Backend contract gaps (remaining)
1. **Hero eyebrow / index label**: no fields (locale labels).
2. **Hero primary CTA** ("Talk to an expert" → /contact): site chrome, no field.
3. **Proof metrics** (`proofMetric`/`proofPoint`), `sectorServices` and `procurementItems.itemDescription`: exist but have no slot in the approved cards; unused. `securityFaqs` is a per-industry FAQ, not the page FAQ.
4. **Industry detail route**: the CMS `uri` is `/industry/<slug>/`; the frontend has no such page, so cards link through `ctaUrl` only.
5. **Differ items design**: items are fetched but hidden until the Designer approves a list slot (see "Design decisions").

Resolved in Slice 14: card headline, sector icon, lead/accent heading, "How does CX differ", FAQ, explicit order.

## Content Team outstanding items
**Both languages**
- Fill `industryHeadline` and upload `sectorIcon` (transparent monochrome PNG/SVG, ~24 px) for every industry.
- Fill the hub: `hubHeadingLead` + `hubHeadingAccent`, `differ` (heading, description, optional items) and `faq` (heading + question/answer pairs), plus the Arabic twins (`hubHeadingLeadAr`, `hubHeadingAccentAr`, `differAr`, `faqAr`). Nothing is borrowed from English.
- Set `menuOrder` on every industry (10, 20, 30…).
- Hub `hubHeading` is `BBB`; `hubIntro` and every CTA field are empty.

**English (7 published)**
- `Banking Insurance & Fintech 2` (id 10020) is a duplicate/test of id 9603 (same intro and tags). It renders as a seventh card; unpublish or delete it.
- All `proofMetric` / `proofPoint` hold unfilled templates (`[PROOF METRIC]`, `[PROOF POINT: one line]`); treated as empty.
- `procurementItems`: 2 of 5 items on BFSI/Real estate/Logistics have no description; Utilities has 4 items (the static design has metrics here, `SLA 68% → 94%`…). Confirm the intended tags.
- All `heroImage` are the same 183x148 placeholder; `featuredImage` alt text is empty on every record.
- `ctaUrl` values (see next section).

**Arabic (3 published; EN has 7)**
- Missing Arabic records: Utilities, Logistics, Real estate, and the 7th record. Only Healthcare, Telecom and Government exist. The Arabic page therefore shows 3 sectors (the design shows 6).
- `الرعاية الصحية` (healthcare, id 9657) is Polylang-linked to the English **Banking** record (id 9603) and has no English Healthcare counterpart; the Arabic set (Healthcare, Telecom, Government) does not match the English six groups. Decide the sector list, then fix the translation links.
- No Arabic featured image on any record; `heroImage` is a generic placeholder.
- Arabic `tags` (procurement titles) are 3 items each; confirm.

**Incorrect CTA URLs (all 10 records)**
All card `ctaUrl` values are absolute URLs on the CMS host (`https://cms.infoline.om/…`, e.g. `…/industry/banking-insurance-fintech/` on five records, `https://cms.infoline.om/` on the rest). The CMS host is the headless back end, so the frontend deliberately renders **no button** for them. Enter public site paths (e.g. `/contact`) and the buttons appear with no code change.

## Related notes
- **Home industries rail** now reads `sectorIcon` and the shared order; its `#sec-<slug>` links resolve to the same slugs as the Industries page (changed in the Home slice, covered here because the order and icon contracts are shared).
- Test `Industry` by-URI query (`INDUSTRY_BY_URI`) is untouched; no detail page consumes it yet.
- Reduced-motion logo ticker (Slice 4/5 open point): resolved. With reduced motion the ticker is replaced by the single logo set wrapped over as many rows as needed, centred, unclipped and fully exposed to assistive technology. Designer confirmation is still welcome. (The Home **Partners** band got the same treatment in Slice 14: see `clients-partners-handoff.md`.)

## Remaining accessibility notes
- The card photo's alt text is the title when the CMS media has no alt (all current records).
- New Arabic UI strings (`IndustriesPage.states.*`) were written by analogy with `CaseStudiesPage.states.*` and need a native review.
- With an empty hub hero the page has no `<h1>` until the Content Team fills the hero headline.
