# Solutions — CMS handoff (Slice 7, completed in Slice 14)

Verified read-only against `https://cms.infoline.om/graphql` on 2026-11-11 (Slice 7) and 2026-11-18 (Slice 14). No data was written.
Slice 14 integrates the contract the Backend delivered on 2026-11-15 (`Infoline_CMS_Update_2026-11-15.md`; that file is not in this repository, so every field below was verified by introspection of the live schema instead).

## What is connected
`/[locale]/solutions` and the rail of `/[locale]/solutions/managed-branch-retail` read the `solutions` listing
(`getSolutions`, `lib/solutions.ts`, limit 50, not a design count) and the Solutions hub (`getHubs(locale).solutions`).
Locale is the Polylang `language` filter; Arabic is never filled from English (Arabic reads only the `solutionsHubAr` group).
**Order is the Content Team's `menuOrder`**: the list query carries `where: { language, orderby: { field: MENU_ORDER, order: ASC } }`
(one shared constant, `ORDER_BY_MENU_ORDER` in `lib/wp/queries.ts`). Nothing re-sorts on the client, so the catalogue, hero index,
`#cat-<slug>` anchors, standalone-page rail and the Homepage "What we do" highlights always agree.
Empty parts are omitted, never replaced by static copy. Failure and "no records" show a status line.
Pages are dynamic with the established 300 s data-cache revalidation: content changes appear without a rebuild.

| Design element | CMS source | Notes |
|---|---|---|
| Hero index + rail entries (`01`…) | `title`; number = position in served order | |
| Anchor `#cat-<slug>` | slug of `uri` (decoded for Arabic) | |
| ~~Rail secondary line~~ | `solutionContent.serviceFamily` | **no longer rendered** (Batch 2, Figma 636:21781: rail rows are single-line); field is still read |
| **Card headline** (bold line under the title) | `solutionContent.serviceHeadline` | omitted when empty |
| **Summary line** | `solutionContent.serviceSummary` | replaces the old `heroSupportingDescription` mapping (field no longer requested) |
| ~~"What this covers" paragraphs~~ | `problemStatement` | **no longer rendered** (Batch 2: block removed in the approved design); field is still read |
| Capability tags | `services[].service` | |
| Icon | `solutionContent.icon` | colour mask: needs a transparent PNG/SVG |
| Photo (shown 290x420, centre `object-cover`) | `featuredImage`; alt = media alt, else decorative | column omitted without image |
| Button | `ctaLabel` + `ctaUrl` | both required, public destination only |
| Catalogue title / intro | hub `solutionsHeading` / `solutionsIntro` (`*Ar` for AR) | |
| **Page hero** | hub `hero`: `titleLead` + `titleAccent` (h1 segments), `description`, `primaryLabel/Url`, `secondaryLabel/Url` (AR: `heroAr`) | each part omitted when empty; no h1 renders while both title parts are empty; `<title>`/description use the same values |
| **Partner CTA band** | hub `partnerCta`: `heading`, `description`, `primaryLabel/Url`, `secondaryLabel/Url` (AR: `partnerCtaAr`) | band omitted without a heading; each button needs label + public URL; the old disabled "Partner with Infoline" placeholder is gone |
| **FAQ** | hub `faq`: `heading`, `items[{question, answer}]` (AR: `faqAr`) | section omitted without a complete pair; rows missing either half are dropped |

Eyebrows ("The catalogue", "Common questions"), the "What this covers" label and the status lines are UI labels and stay in the locale files. The hero/partner/FAQ editorial copy was **removed** from the locale files.

## Managed Branch & Retail (ninth service)
The Backend confirmed the Content Team will publish it as a `Solution` record. The catalogue is ready: a record whose slug is
`managed-branch-retail` (or its Polylang copy `managed-branch-retail-2`) is rendered **dynamically like every other record**
(numbered by its `menuOrder` position, family/headline/summary/tags/CTA from the CMS) and the static "Managed Branch" link
entries in the hero index and catalogue rail step aside, so it never appears twice. Until it is published the static entry stays and is
numbered `count + 1`. The separate page `/solutions/managed-branch-retail` is unchanged (still static, EN only); its rail lists the other
services and its own entry last. The record was not fabricated and nothing was written to the CMS.
**Content Team: use the slug `managed-branch-retail` (and let Polylang create `-2` for Arabic); any other slug is shown as an extra service next to the static entry.**

## Live state (2026-11-18)
- EN 8 services, AR 3. **`menuOrder` is null on all of them**, so the served order is whatever WordPress returns for equal values (newest first today).
- **`serviceFamily`, `serviceHeadline`, `serviceSummary` are empty on every record, EN and AR.** Rail lines, card headlines and summary lines are therefore absent today (no static restore).
- **Hub `hero`, `partnerCta`, `faq` are empty in both languages** (EN and AR groups): the Solutions page currently shows no h1, hero paragraph, hero buttons, partner band or FAQ. This is intended until the Content Team fills them.
- Hub heading EN reads "Eight services, one operating model" (a hard-coded count: it will be wrong once the ninth record is published). AR heading/intro empty.

## Backend contract gaps (remaining)
1. **Metric / facts** (`80/20`, "24/7 live…"): still no fields; not rendered.
2. **Managed Branch & Retail page** (`/solutions/managed-branch-retail`): detail content stays in the locale files (static, EN only, "Arabic version to be added"). It needs its own fields (or a detail route reading the Solution record) before it can be CMS-managed. No frontend detail route exists for `/solutions/<slug>/`.
3. **Hero eyebrow**: the contract has no eyebrow field; "Solutions" stays a locale label.
4. **Hero secondary button as an in-page jump**: the CMS URL `#catalogue` is accepted (hash links are allowed). Any other value is validated as a public URL.

Resolved in Slice 14: service family, card headline, summary field, page hero, partner CTA, FAQ, explicit order.

## Content Team outstanding items
- **Fill, EN and AR**: `serviceFamily`, `serviceHeadline`, `serviceSummary` on every service; hub Hero (lead, accent, description, both buttons), Partner CTA (heading, description, both buttons) and FAQ (heading + question/answer pairs). The Arabic groups (`heroAr`, `partnerCtaAr`, `faqAr`) must be filled separately: nothing is borrowed from English.
- **Set `menuOrder`** on every Solution (10, 20, 30… so inserting is easy) and check the published order on `/solutions`.
- **Publish Managed Branch & Retail as a Solution** (slug `managed-branch-retail`, EN + AR with the Polylang link) and change the hub heading "Eight services" (hard-coded count).
- **Missing Arabic**: 5 of 8 services (the EN records without a `translations` entry: HR Outsourcing, Technology Services, Workforce Management, Business Intelligence, Training as a Service). The 3 AR records are linked to *Quality as a Service*, *CX Transformation* and *CX Operations* but carry pillar copy.
- **Placeholder / copied content**: 7 EN + 3 AR records hold pillar text (a quoted problem statement, `pillarLabel` "Pillar 03", 4 services) copied across records. The old `heroSupportingDescription` is the same English sentence on every record (including Arabic ones) and is no longer displayed.
- **CTA destinations** (service buttons and hub buttons): `CX Operations` points at the CMS host (hidden). The other 7 EN and 3 AR use `/solutions/<pillar>/` paths (e.g. `/solutions/people-finance-outsourcing/`) that **do not exist on the public site** and will 404; supply real public destinations (e.g. `/contact`). Hub button URLs are validated the same way: a CMS-host or unknown-path URL hides the button and logs a one-time `[cms] CTA destination … not a page on this site` message.
- **Media**: every EN photo is the same `Rectangle-108.png` (290x528, no alt text); AR records have **no featured image** (card has no photo). EN icon `customer-service-02.png` is the same on all records; AR icon `download.png` is a 183x148 non-transparent image (renders as a solid block when used as an icon mask) — replace with a transparent monochrome 24x24 icon.

## Verification (Slice 14)
Unit: `tests/unit/wp/solutions.test.ts`, `cms-contract.test.ts` (query ordering, EN/AR group mapping, empty/partial/null-ACF), `home.test.ts`, `tests/unit/components/solutions-industries-sections.test.tsx` (sections, empty states, no static tokens).
Browser: `tests/e2e/solutions/*` and `tests/e2e/cms/cms-scenarios.spec.ts` against the local CMS stub (fixtures carry realistic EN/AR values; the `shuffled-order` scenario stores records in reverse `menuOrder` and the stub applies `MENU_ORDER` like WPGraphQL).
