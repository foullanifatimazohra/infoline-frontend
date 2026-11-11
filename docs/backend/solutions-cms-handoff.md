# Solutions — CMS handoff (Slice 7)

Verified read-only against `https://cms.infoline.om/graphql` on 2026-11-11. No data was written.

## What is connected
`/[locale]/solutions` and the rail of `/[locale]/solutions/managed-branch-retail` read the `solutions` listing
(`getSolutions`, `lib/solutions.ts`, limit 50, not a design count) and the Solutions hub (`getHubs(locale).solutions`).
Locale is the WPML `language` filter; Arabic is never filled from English. CMS order is kept (no order field, so
newest first). Empty parts are omitted, never replaced by static copy. Failure and "no records" show a status line.
Pages are dynamic with the established 300 s data-cache revalidation: content changes appear without a rebuild.

| Design element | CMS source | Notes |
|---|---|---|
| Hero index + rail entries (`01`…) | `title`; number = position | managed-branch entry is numbered count+1 |
| Anchor `#cat-<slug>` | slug of `uri` (decoded for Arabic) | |
| Catalogue title / intro | hub `solutionsHeading` / `solutionsIntro` (`*Ar` for AR) | omitted when empty |
| Icon | `solutionContent.icon` | used as a colour mask: needs a transparent PNG/SVG |
| Card summary line | `solutionContent.heroSupportingDescription` | see gap 3 |
| "What this covers" paragraphs | `problemStatement`, one paragraph per blank-line-separated block | label stays in locale files |
| Capability tags | `services[].service` | |
| Photo (290x528) | `featuredImage`; alt = media alt, else decorative | column omitted without image |
| Button | `ctaLabel` + `ctaUrl` | both required, public destination only |

## Design impact of the current CMS
- **Catalogue shows 8 services (EN) and 3 (AR)**, not the designed nine; the ninth (Managed Branch) is a separate static page.
- **Rail secondary line ("CX & BPO") and card headline ("You own the customer…") are not rendered**: no field (gap 1, 2).
- **Only `CX Operations` (EN, id 9401) holds design-shaped content.** The other 7 EN and all 3 AR records hold the
  old *pillar* copy (`pillarLabel` "Pillar 03", a quoted problem statement, 4 services) copied across records, so their
  cards show that text, not service copy.
- **Hero paragraph, hero title and hero buttons stay in the locale files**: no CMS field (gap 4).
- AR catalogue heading and intro are empty (`solutionsHubAr` null) → not shown.

## Backend contract gaps
1. **Service family** (rail line, e.g. `CX & BPO`): no field. `pillarLabel` is not mapped (holds `Pillar 03` on 7 records, the headline on 1).
2. **Card headline** (bold line under the title): no field. Needs `serviceHeadline` (text, per language).
3. **Summary line**: mapped to `heroSupportingDescription`, whose name says hero; it holds the same text on all 8 EN and all 3 AR records.
   Confirm it is the card summary or add `serviceSummary`.
4. **Page hero** (eyebrow, title lead/accent, paragraph, two buttons): no field. Needs a Solutions hub group (`heroTitleLead`, `heroTitleAccent`, `heroDescription`, CTAs) with `*Ar` twins.
5. **Order**: no `menuOrder`/order field; numbering is positional.
6. **Metric / facts** (`80/20`, "24/7 live…") and a **CMS-managed ninth service (Managed Branch & Retail)**: no fields/record. Its page is static (EN) and has no Arabic ("Arabic version to be added" in the content brief).
7. **Partner CTA band, FAQ, Clients heading**: no contract; static (Clients logos are CMS-managed already).
8. **`SOLUTION_BY_URI`** now also requests `heroSupportingDescription`; no frontend detail route exists for `/solutions/<slug>/`.

## Content Team outstanding items
- **Missing Arabic**: 5 of 8 services (the EN records without a `translations` entry: HR Outsourcing, Technology Services, Workforce Management, Business Intelligence, Training as a Service). The 3 AR records are linked to *Quality as a Service*, *CX Transformation* and *CX Operations* but carry pillar copy.
- **Placeholder / copied content**: 7 EN + 3 AR records hold pillar text (above). `heroSupportingDescription` is the same English sentence on every record, including Arabic ones.
- **CTA destinations**: `CX Operations` points at the CMS host (hidden). The other 7 EN and 3 AR use `/solutions/<pillar>/` paths (e.g. `/solutions/people-finance-outsourcing/`) that **do not exist on the public site** and will 404; supply real public destinations (e.g. `/contact`).
- **Media**: every EN photo is the same `Rectangle-108.png` (290x528, no alt text); AR records have **no featured image** (card has no photo). EN icon `customer-service-02.png` is the same on all records; AR icon `download.png` is a 183x148 non-transparent image (renders as a solid block when used as an icon mask) — replace with a transparent monochrome 24x24 icon.
- Hub: AR heading and intro empty. EN heading reads "Eight services, one operating model" (design: nine).
