# Case Studies — CMS handoff (Slice 5, completed in Slice 15)

Slice 5 verified read-only against `https://cms.infoline.om/graphql` on 2026-11-11. Slice 15 re-verified the
live schema and data on 2026-11-18 after the Backend delivery of 2026-11-15. No Production writes.

## What is connected

`/[locale]/case-studies` is driven by the existing `caseStudies` list (`getCaseStudies`, widened to the same
field set as `CASE_STUDY_BY_URI`) and the `getHubs(locale)` Case Studies options. One loader:
`lib/case-studies.ts`. Data is cached through `wpFetch` (Next data cache, `revalidate: 300`), so CMS edits
show within ~5 minutes with no frontend change or redeploy. There is no on-demand revalidation webhook yet.

| Design element | CMS source | Behaviour when empty |
| --- | --- | --- |
| Hero headline (h1), lead run | Hub `hubHeading` / `hubHeadingAr` | run omitted |
| Hero headline (h1), accent run | Hub `hubHeadingAccent` / `hubHeadingAccentAr` | run omitted; **no h1 at all when both are empty** |
| Chapter title (h2) | post `title` | record skipped |
| Chapter order and number `01.` | `menuOrder` ascending (null = 0), ties keep CMS response order; number = position after ordering | n/a |
| Tag and "Service line" | `relatedServices[0].title` | omitted |
| "The client" | `clientName` | block omitted |
| "Operating scale" | `scale` | block omitted |
| 01 Challenge | `challenge` | block omitted; later steps renumber |
| 02 Approach | `approachRows[]` `{label, text}`: bold label + text per row (label optional; rows without text dropped). If there are no rows, the plain `approach` text, one paragraph per line | block omitted when neither exists |
| 03 Results cards | `results[].after` (figure) + `results[].measure` (text) + `results[].unit` (blue unit word beside the figure) | card dropped unless figure and text exist; unit omitted when empty; block omitted if no card |
| Quote + attribution | `clientQuote`; `quoteName`, `quoteTitle`, `quoteOrganisation` joined with ", " | no quote text = no block; attribution omitted if all parts empty |
| Hero "headline movement" rows | `featuredResult` (value) + `resultMetric` (title) + first related service (subtitle); first 3 | panel omitted if no row qualifies |
| Hero intro paragraph | Hub `hubIntro` / `hubIntroAr` | paragraph omitted |
| Meta title | eyebrow label + hub headline | eyebrow label only when the hub headline is empty |
| Meta description | Hub intro | no description tag |
| Closing band | Hub `ctaHeading`, `ctaDescription`, `ctaLabel`, `ctaUrl` (+ `*Ar`) | band omitted without heading; button omitted without label **and** a safe URL |

Page states (all server-rendered, never mixed): `cms`, `empty` (CMS answered with none), `error` (CMS
failed; a distinct message, never shown as empty). There is **no** static content fallback, including the hero
headline: the locale files no longer feed it. Missing Arabic translations simply produce fewer Arabic records
and no Arabic headline: English text is never substituted. Links are validated (`http(s)`, `mailto`, `tel`,
`#`, root-relative); `javascript:`, `//host` and bare words are dropped, and a CMS `/ar/...` path is not
double-prefixed.

**Unfilled templates are hidden.** A field whose whole value is `[ ... ]` (e.g. `[RESULT: 00%]`,
`[CLIENT NAME]`, `[النتيجة: -00٪]`) is treated as empty so it never reaches the public page. This applies to
the new fields too (a `[UNIT]` unit, a `[LABEL]` row label, a templated headline). Real text is untouched.

## Slice 15 — contract fields (verified 2026-11-18 by read-only introspection)

| GraphQL | Frontend |
| --- | --- |
| `CaseStudy.menuOrder: Int` | `CaseStudy.menuOrder`; `sortByMenuOrder` in `lib/wp/api.ts` (same rule as `lib/clients.ts`), applied in `getCaseStudies`, the single listing consumer |
| `caseStudyCoreContent.approachRows { label text }` (list) | `CaseStudy.approachRows` → chapter `approachRows` |
| `caseStudyCoreContent.results { measure before after unit }` (list) | `CaseStudyResult.unit` → result `unit` (`before` still has no slot) |
| `caseStudiesSettings.caseStudiesHub { hubHeading hubHeadingAccent }` | `Hubs.caseStudies.heading` / `headingAccent`, EN |
| `caseStudiesSettings.caseStudiesHubAr { hubHeadingAr hubHeadingAccentAr }` | same, AR; EN and AR are never mixed |

The detail query (`CASE_STUDY_BY_URI`) carries the same fields. Ordering applies to the listing only; curated
selections (Insights hub "selected case studies", service `relatedCaseStudy`) keep the order the editor chose.

## Live state (2026-11-18)

EN: 4 records, AR: 2 (unchanged since 2026-11-11, same IDs and the same placeholder/duplicate issues, see
below). On every record: **`menuOrder` is null, `approachRows` is null, and every `results[].unit` is null.**
Hub: EN `hubHeading` is still the test value **`"AAA"`**, `hubHeadingAccent` is empty; AR `hubHeadingAr` and
`hubHeadingAccentAr` are empty. Consequences on the public page today:

- **The EN hero h1 reads "AAA"** until the Content Team replaces it (the field is now rendered, by contract).
- **The AR page has no h1** until the Arabic hub headline is entered (no English substitute).
- Chapter order is the CMS default (newest first), because `menuOrder` is unset everywhere.
- Approach shows the plain `approach` text; no labelled rows and no unit words yet.

None of this is a failed API integration: the fields exist, are queried and mapped, and render as soon as
content is entered. Verified with isolated fixtures (see Tests).

| id | lang | title | Polylang pair | notes |
| --- | --- | --- | --- | --- |
| 10019 | EN | Six channels. One queue. One customer history **2** | none | duplicate of 9698 (title suffix `2`) |
| 9698 | EN | Six channels. One queue. One customer history | none | all placeholders |
| 9502 | EN | Service level up 26 points while more calls were handled | 9654 | quote fields are `[...]` templates |
| 9501 | EN | A score that had not moved in quarters, up seven points in six months | 9651 | approach is a 3-line People/Process/Technology text; one all-null result row |
| 9654 | AR | حل الاستفسارات باستخدام شات بوت Gen-AI المُدار | 9502 | every field a template or **English** body text |
| 9651 | AR | تقليل متوسط وقت التعامل لشركة خدمات وطنية | 9501 | hero image set (`images.png`); other fields templates / English |

## Resolved by the 2026-11-15 delivery (Slice 15)

- **Headline structure** (was gap 1): `hubHeadingAccent` / `hubHeadingAccentAr` delivered and connected.
- **Approach rows** (was gap 2): `approachRows` delivered and connected. The frontend still never parses labels
  out of free text; the plain `approach` text is the fallback only when no rows exist.
- **Result unit** (was gap 3, part): `unit` delivered and connected.
- **Ordering** (was gap 5): `menuOrder` delivered and connected.

## Remaining contract gaps and decisions

Classified: **F** existing field, content missing · **G** GraphQL field missing · **R** relationship
missing · **T** translation missing · **M** media missing.

1. **Designer decision – `before` value.** `before` exists on each result but the approved design has no slot
   for it, so it is not shown. Confirm it should stay hidden. Also confirm `after` is the intended headline
   figure (several current rows contradict their own text, see Content Team).
2. **Designer decision – hero image.** `heroImage` exists but the approved Case Studies design has no image
   slot, so it is not rendered (9651 has one). Either add the slot to the design or remove the field from the brief.
3. **G – per-case-study CTA.** `ctaHeading/Description/Label/Url` exist per record but the design has one
   page-level band (Hub). Per-record values are not shown. Every current record has
   `ctaUrl = https://cms.infoline.om/` (the CMS origin), which would be an invalid destination if ever surfaced.
4. **G – sector filter.** Still no `industrySectors` where-arg on `caseStudies` (filtering is client-side; the
   page does not filter).
5. **No detail route.** Case studies have a CMS `uri` (`/case_studies/...`) but the frontend has no detail page,
   so chapters are not linked. Needs a product decision if per-case pages are wanted.
6. **R/T – Clients (Slice 4 follow-up).** Polylang `Client.translations` is empty for all 18 EN and both AR clients,
   so the Arabic logo fallback (Arabic logo, else the English logo of the same Polylang-linked record) is
   implemented and tested but has nothing to link. Content must link each AR client to its EN original in Polylang;
   the frontend never matches by company name.
7. **Partners (unchanged).** Wired to the Client partner classification in Slice 13, see `clients-partners-handoff.md`.
8. **Unused locale keys.** `CaseStudiesPage.hero.titleLead/titleAccent` in `locales/*.json` are no longer used
   by this page (the Insights "proof" block still reuses the Arabic wording). They can be removed once Insights
   is decided; they are not a fallback.

## Content Team outstanding

- **Hub headline, EN and AR (new, visible today):** replace `hubHeading` "AAA" with the headline lead, fill
  `hubHeadingAccent` (EN) and `hubHeadingAr` + `hubHeadingAccentAr` (AR). Until then EN shows "AAA" and AR has no h1.
- **`menuOrder`** on each Case Study (and its translation) to set the chapter order. Equal or empty values
  keep the CMS default order.
- **`approachRows`** (People / Process / Technology, with label and text) per case study, EN and AR. Until then
  the plain `approach` text shows.
- **`results[].unit`** ("Points", "Months", …) per result, EN and AR, where the design has a unit word.
- **Remove or complete the test records.** 10019 and 9698 are template duplicates; 9698/10019 have no Arabic
  translation.
- **Fill every `[...]` template** (`featuredResult`, `resultMetric`, `clientName`, `scale`, `engagementLength`,
  `heroMetrics`, quotes, results). Until then those blocks are hidden. Hero movement rows need a real
  `featuredResult` **and** `resultMetric`.
- **Real quotations** with `quoteName`, `quoteTitle`, `quoteOrganisation` (current quote text includes `DEMO`).
- **Results**: each needs a figure in `after` and a description in `measure`. Several current figures
  contradict their own text (9501: `measure` says 74% to 77% but `before/after` are 74%/71%; "Months sustained
  above the 85% target" has `after: 85%`).
- **Arabic**: 9654 and 9651 are English or template text; translate challenge, approach, results (including
  the `measure` text of every result), CTA. Polylang pairs look mismatched (EN "Service level up 26 points" is
  paired with AR "Gen-AI chatbot deflection"; EN "A score that had not moved…" with AR "Cutting average handle
  time"). Verify the pairs.
- **Related service** on every record (drives tag, service line and hero subtitle). AR records have none.
- **Hero images** only if Design adds a slot (decision 2).
- **Hub**: fill `hubIntro`, `ctaHeading`, `ctaDescription`, `ctaLabel`, `ctaUrl` in EN and AR (the closing band
  and hero intro stay hidden until then). Use a site path such as `/contact`.
- **Clients**: see `clients-cms-handoff.md`; additionally link AR clients to their EN originals in Polylang.

## Design approval required

- Whether `before` should appear on result cards (no slot today).
- Whether the hero image gets a slot.
- Unit word styling is the approved blue (brandblue-500) 14px bold word beside the figure; no Figma reference
  image for this page is stored in `tests/visual/figma/`, so the comparison with the approved frame is a
  **missing visual reference, not a failure**. Designer to confirm the unit placement and the labelled-row
  styling (bold label then text) against Figma `406:4321` when content exists.

## Tests (Slice 15)

Unit: `tests/unit/wp/case-studies.test.ts` (rows, unit, headline, `menuOrder`, partial content, API failure vs
empty), `tests/unit/wp/cms-contract.test.ts` (queries carry the new fields, reversed stub response is ordered,
EN/AR hub accent, partial/null groups), `tests/unit/components/case-studies-ui.test.tsx` (rows, unit, empty
headline, no locale fallback). E2E (isolated CMS stub): `tests/e2e/case-studies/*` at 1440px and 390px, EN and
AR (RTL), reduced motion, scroll reveal and counters, no horizontal overflow, no console errors.
