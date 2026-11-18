# Case Studies — CMS handoff (Slice 5)

Verified read-only against `https://cms.infoline.om/graphql` on 2026-11-11. No Production writes.

## What is connected

`/[locale]/case-studies` is driven by the existing `caseStudies` list (`getCaseStudies`, widened to the same
field set as `CASE_STUDY_BY_URI`) and the `getHubs(locale)` Case Studies options. One loader:
`lib/case-studies.ts`. Data is cached through `wpFetch` (Next data cache, `revalidate: 300`), so CMS edits
show within ~5 minutes with no frontend change or redeploy. There is no on-demand revalidation webhook yet.

| Design element | CMS source | Behaviour when empty |
| --- | --- | --- |
| Chapter title (h2) | post `title` | record skipped |
| Chapter number `01.` | position in CMS order (not a CMS field) | n/a |
| Tag and "Service line" | `relatedServices[0].title` | omitted |
| "The client" | `clientName` | block omitted |
| "Operating scale" | `scale` | block omitted |
| 01 Challenge | `challenge` | block omitted; later steps renumber |
| 02 Approach | `approach`, one paragraph per line | block omitted |
| 03 Results cards | `results[].after` (number) + `results[].measure` (text) | card dropped unless both exist; block omitted if none |
| Quote + attribution | `clientQuote`; `quoteName`, `quoteTitle`, `quoteOrganisation` joined with ", " | no quote text = no block; attribution omitted if all parts empty |
| Hero "headline movement" rows | `featuredResult` (value) + `resultMetric` (title) + first related service (subtitle); first 3 | panel omitted if no row qualifies |
| Hero intro paragraph | Hub `hubIntro` / `hubIntroAr` | paragraph omitted |
| Meta description | Hub intro | no description tag |
| Closing band | Hub `ctaHeading`, `ctaDescription`, `ctaLabel`, `ctaUrl` (+ `*Ar`) | band omitted without heading; button omitted without label **and** a safe URL |

Page states (all server-rendered, never mixed): `cms`, `empty` (CMS answered with none), `error` (CMS
failed; a distinct message). There is **no** static content fallback. Missing Arabic translations simply
produce fewer Arabic records: English text is never substituted. Links are validated (`http(s)`, `mailto`,
`tel`, `#`, root-relative); `javascript:`, `//host` and bare words are dropped, and a CMS `/ar/...` path is
not double-prefixed.

**Unfilled templates are hidden.** A field whose whole value is `[ ... ]` (e.g. `[RESULT: 00%]`,
`[CLIENT NAME]`, `[النتيجة: -00٪]`) is treated as empty so it never reaches the public page. Real text is
untouched (including text that merely contains brackets). Filling the field with real content makes it appear.

## Verified data (2026-11-11)

EN: 4 records, AR: 2. Newest first.

| id | lang | title | WPML pair | notes |
| --- | --- | --- | --- | --- |
| 10019 | EN | Six channels. One queue. One customer history **2** | none | duplicate of 9698 (title suffix `2`) |
| 9698 | EN | Six channels. One queue. One customer history | none | all placeholders |
| 9502 | EN | Service level up 26 points while more calls were handled | 9654 | quote fields are `[...]` templates |
| 9501 | EN | A score that had not moved in quarters, up seven points in six months | 9651 | approach is a 3-line People/Process/Technology text; one all-null result row |
| 9654 | AR | حل الاستفسارات باستخدام شات بوت Gen-AI المُدار | 9502 | every field a template or **English** body text |
| 9651 | AR | تقليل متوسط وقت التعامل لشركة خدمات وطنية | 9501 | hero image set (`images.png`); other fields templates / English |

Hub: EN `hubHeading` is the test value `"AAA"`; every other Hub field, EN and AR, is empty. Hero images: only
9651 has one.

## Backend contract gaps

Classified: **F** existing field, content missing · **G** GraphQL field missing · **R** relationship
missing · **T** translation missing · **M** media missing.

1. **G – headline structure.** The approved H1 is two typographic runs (lead + accent: "Three operations, three"
   / "numbers that moved"). The Hub exposes one `hubHeading` string. The headline therefore stays in
   `locales/*.json` (`CaseStudiesPage.hero.titleLead/titleAccent`) rather than being flattened. Needs e.g.
   `hubHeadingAccent` / `hubHeadingAccentAr`. The EN `hubHeading` ("AAA") is not used.
2. **G – approach rows.** Chapter 1 in the design is a labelled list (People / Process / Technology).
   `approach` is a single textarea, so it renders as plain paragraphs. Needs a repeater `{label, text}` to
   restore the labelled rows. The frontend does not parse labels out of free text.
3. **G – result unit.** The design splits a result into figure, a blue **unit** word ("Points", "Months") and
   text. The CMS has `measure`, `before`, `after`; there is no `unit`. The unit styling is therefore not
   rendered and `before` is not shown. Needs `unit` (and a decision whether `before` should appear).
   Also confirm that `after` is the intended headline figure.
4. **Designer decision – hero image.** `heroImage` exists but the approved Case Studies design has no image slot,
   so it is not rendered (9651 has one). Either add the slot to the design or remove the field from the brief.
5. **G – ordering.** No order field; CMS default (newest first) decides chapter order and numbering.
6. **G – per-case-study CTA.** `ctaHeading/Description/Label/Url` exist per record but the design has one
   page-level band (Hub). Per-record values are not shown. Every current record has
   `ctaUrl = https://cms.infoline.om/` (the CMS origin), which would be an invalid destination if ever surfaced.
7. **G – sector filter.** Still no `industrySectors` where-arg on `caseStudies` (filtering is client-side; the
   page does not filter).
8. **No detail route.** Case studies have a CMS `uri` (`/case_studies/...`) but the frontend has no detail page,
   so chapters are not linked. Needs a product decision if per-case pages are wanted.
9. **R/T – Clients (Slice 4 follow-up).** WPML `Client.translations` is empty for all 18 EN and both AR clients,
   so the Arabic logo fallback (Arabic logo, else the English logo of the same WPML-linked record) is
   implemented and tested but has nothing to link. Content must link each AR client to its EN original in WPML;
   the frontend never matches by company name.
10. **Partners (unchanged).** Still no Client/Partner field; the Home Partners band stayed static at that time (wired to the Client partner classification in Slice 13, see `clients-partners-handoff.md`).

## Content Team outstanding

- **Remove or complete the test records.** 10019 and 9698 are template duplicates; 9698/10019 have no Arabic
  translation.
- **Fill every `[...]` template** (`featuredResult`, `resultMetric`, `clientName`, `scale`, `engagementLength`,
  `heroMetrics`, quotes, results). Until then those blocks are hidden. Hero movement rows need a real
  `featuredResult` **and** `resultMetric`.
- **Real quotations** with `quoteName`, `quoteTitle`, `quoteOrganisation` (current quote text includes `DEMO`).
- **Results**: each needs a figure in `after` and a description in `measure`. Several current figures
  contradict their own text (9501: `measure` says 74% to 77% but `before/after` are 74%/71%; "Months sustained
  above the 85% target" has `after: 85%`).
- **Arabic**: 9654 and 9651 are English or template text; translate challenge, approach, results, CTA. WPML
  pairs look mismatched (EN "Service level up 26 points" is paired with AR "Gen-AI chatbot deflection"; EN
  "A score that had not moved…" with AR "Cutting average handle time"). Verify the pairs.
- **Related service** on every record (drives tag, service line and hero subtitle). AR records have none.
- **Hero images** only if Design adds a slot (item 4).
- **Hub**: replace `hubHeading` "AAA" (unused today), fill `hubIntro`, `ctaHeading`, `ctaDescription`,
  `ctaLabel`, `ctaUrl` in EN and AR (the closing band and hero intro stay hidden until then). Use a site path
  such as `/contact`.
- **Clients**: see `clients-cms-handoff.md`; additionally link AR clients to their EN originals in WPML.
