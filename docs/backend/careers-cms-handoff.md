# Careers — CMS handoff (Slice 8)

> **Update 2026-11-18 (Slice 12):** the Backend delivered `careersSettings` (EN `careersPage`, AR `careersPageAr`). Gaps 1 and 2 below are resolved and the page body is connected; the remaining open items (vacancy `portalUrl`, `employeeVoices` / `cultureImage` with no design slot, vacancy records) are unchanged. See `careers-page-handoff.md`.

Verified read-only against `https://cms.infoline.om/graphql` on 2026-11-11 (schema introspection + live queries). No data was written.

## What is connected
- **Vacancies table** (`/[locale]/careers`): `careers` listing → `location`, `discipline`, `jobType`, `title` (Slice 1, unchanged).
- **Apply controls**: stay disabled. No CV upload API, form or Turnstile is activated.
- **Page body** (hero, capability, "Why join" cards, traits, closing CTA): **superseded by Slice 12** — now CMS-driven from `careersSettings`; see `careers-page-handoff.md`. The "Why the page body is not wired" section below is kept as history only.

## Verified `careersCoreContent` fields
`headline`, `cultureStatement`, `cultureImage` (media), `employeeVoices[] {name, role, quote, employeePhoto}`, `benefits[] {benefit}`,
`portalLabel`, `portalDescription`, `portalUrl`, plus the vacancy fields `location`, `discipline`, `jobType`.

## Why the page body is not wired (Backend contract gap)
1. **Page-level fields live on each vacancy.** `careersCoreContent` belongs to the `Career` (vacancy) post type. There is no Careers page/options object (`careersSettings` does not exist), so the page headline, culture statement, benefits and employee voices are repeated on every vacancy. Live data disagrees between records:
   - EN: 3 of 4 vacancies hold placeholder text (`"We empower."`, `"Lorem Ipsum…"`, `benefit 1/2`); "Customer Experience Agent" holds real-looking copy.
   - AR: 2 records, different headline/culture copy each.
   Picking "the first/latest vacancy" would make page copy change whenever a vacancy is added or reordered, so none is used.
   **Ask:** a page-level source: an ACF options page `careersSettings` (EN group + `*Ar` group, as for Site/Solutions) or a single designated "Careers page" record.
2. **Design slots with no CMS field:** hero eyebrow, title and description; hero button label; "Why join" eyebrow/title/body and the 4 icon cards (`benefits[]` is one free-text string per benefit, e.g. `"Career Growth Clear opportunities…"` — title and description are merged, so the designed single-line card cannot be split reliably; ask for `benefitTitle` + `benefitDescription`); the 6 "What we look for" traits (no field); closing CTA band ("Don't see your fit?").
3. **No design slot for `employeeVoices` or `cultureImage`.** The approved Careers page has no testimonial section and its hero background is a fixed asset. Not forced into an unrelated element. Needs a design decision if they are meant to be shown.
4. **`portalUrl` / `portalLabel` / `portalDescription`**: `portalUrl` points at the CMS host (`https://cms.infoline.om/`, `/careers/`), which is not a public page. Not used as an application destination; needs **Client confirmation** of the real application portal.

## Content Team outstanding items
- Replace placeholder values (`We empower.`, Lorem Ipsum, `benefit 1`, quote by `jo / web dev`) on EN records 9707, 9706, 9625 and the AR record 9649.
- `employeePhoto` empty on all records; `cultureImage` is the same unrelated cut-out PNG (`download-removebg-preview.png`, no alt text).
- AR vacancies 9649/9648 have empty `location` and `discipline` (only EN records have them).
- Benefit strings carry leading tab characters (`"\tbenefit 1"`) and, in EN, no separator between title and description.
- Only 4 EN + 2 AR vacancies exist.
