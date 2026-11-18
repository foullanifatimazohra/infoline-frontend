# Full CMS Integration: Consolidated Coverage, QA and Handoff

Branch `feature/home-2-redesign`. Originally audited at `b80fd3e` (nine local CMS slices, report commit `9794602`); refreshed after Frontend Stabilization at `08eb04d`. Production CMS `https://cms.infoline.om/graphql`, read-only.
Audit date 2026-11-11; refreshed after `08eb04d` (documentation-only update, no new CMS probes). No deployment, push, merge, CMS write, environment change or source change was made. No form was submitted.

How this report was produced: the nine slice handoffs in `docs/backend/`, `docs/release/company-demo-handoff.md`, `docs/qa/preview-open-issues.md` and `BACKEND_INTEGRATION_TODO.md` were re-read; every mounted page component was checked in `app/[locale]/**`; read-only live CMS probes were made (record counts per language, `pages`, `insights`, `posts`, and a CORS header probe on one media file). Prior findings are linked, not repeated; only deltas and consolidation are written out here.

## Summary for the Backend Developer

- Frontend integration is implemented wherever the verified CMS contracts currently support it.
- **Full CMS integration is not complete.** Several sections cannot become CMS-driven until the missing WordPress contracts below exist.
- The Content Team will populate final content during or after implementation; missing content is tracked separately (section D) and is not a missing API field.
- The approved Figma design must not be compromised: contracts should be shaped to the design, and the frontend will not flatten or reinterpret designed structures.
- Once the missing contracts are implemented, Frontend integration continues in the order given in section J.
- Start at **Backend Developer — Priority Requirements** (section C).
- Sensitive access details found in the official CMS documents during the original audit are intentionally not reproduced here or in any repository document. If any were shared outside controlled channels, Backend should decide on rotation or removal; this report records no secrets.
- Frontend Stabilization (`08eb04d`) resolved FE-01, FE-02 and FE-12 (section E). Backend and Content items are unchanged by it, except that CORS (BE-12) is no longer a launch blocker for the current PNG icons.

Related documents: [home](../backend/home-cms-handoff.md) · [solutions](../backend/solutions-cms-handoff.md) · [industries](../backend/industries-cms-handoff.md) · [case studies](../backend/case-studies-cms-handoff.md) · [about](../backend/about-cms-handoff.md) · [careers](../backend/careers-cms-handoff.md) · [clients](../backend/clients-cms-handoff.md) · [navigation](../backend/navigation-cms-handoff.md) · [forms API](../backend/phase3-forms-api.md) · [Turnstile](../backend/turnstile-activation.md) · [Company Demo handoff](company-demo-handoff.md) · [Preview open issues](../qa/preview-open-issues.md) · [Blog blockers](../../BACKEND_INTEGRATION_TODO.md)

**Slice 14 update (2026-11-18):** the Backend contract of 2026-11-15 (BE-08, BE-09, BE-11 and the `menuOrder` ordering) is integrated for Solutions and Industries; Partners row handling and the Partners reduced-motion layout were corrected. Rows #10-11, #13-14, #16-18 and #20 below changed status accordingly (the live CMS fields are still empty, hence CONTENT_PENDING). Details and Content Team requirements: [solutions](../backend/solutions-cms-handoff.md), [industries](../backend/industries-cms-handoff.md), [clients & partners](../backend/clients-partners-handoff.md). Summary counts further down predate this update.

**Slice 15 update (2026-11-18):** the remaining 2026-11-15 contract (BE-10 and `menuOrder` for Case Studies) is integrated: hub `hubHeading` + `hubHeadingAccent` (EN/AR) as the hero headline, `approachRows` (labelled rows), `results[].unit`, and CMS `menuOrder` ordering. Rows #22-#23 changed status accordingly; the Case Studies hero headline is no longer a static source. The Industries `differ.items` list is fetched but **not rendered** until the Designer approves a list slot (row #17). All newly delivered contracts are now integrated; what remains is Content Team entry and Designer decisions. Details: [case studies](../backend/case-studies-cms-handoff.md), [industries](../backend/industries-cms-handoff.md).

---

## A. Executive summary

- **Engineering is complete only for what the CMS can currently express.** Every CMS contract that exists today is wired, tested against a CMS stub, and read-checked against live data. The remaining gaps are mostly *missing WordPress contracts*, not frontend work.
- **Large parts of the site cannot be CMS-managed yet.** About (9 of 10 sections), Careers page body (5 of 6), Homepage (hero, stats, Why Trust, What Changes, Partners, Three Ways), and the FAQ / CTA / editorial blocks on Solutions and Industries have no WordPress source. They render approved copy from `locales/*.json`.
- **Live CMS content is not launch-grade.** Public pages would currently show a test heading `BBB` on Industries, a duplicate "…2" industry and case study, pillar copy copied across Solutions, `DEMO`-tagged images, CTA buttons pointing to the CMS host or to `/solutions/<pillar>/` URLs that 404, and one test PDF in both About download slots. Arabic has 3 of 8 solutions, 3 of 7 industries, 2 of 18 clients (no logos) and 0 Insights.
- **Three independent dimensions must not be confused:** code (done for existing contracts), contracts (Backend pending), content (Content Team pending). Deployment (IT) is a fourth: nothing from the nine slices is deployed anywhere.
- **Verdict:** ENGINEERING PARTIAL (complete for existing contracts) · BACKEND BLOCKED · CONTENT PENDING · **NOT PRODUCTION READY**. See section K.

Corrections to inherited statements, found while verifying:

1. Live CMS `posts` holds **0 records** in any language (verified, with and without a language filter). `/blog/[slug]` reads `posts`, so only locale-file posts resolve there today. The Blog/Insights listings read the `insights` type (EN 10, AR 0).
2. CORS on CMS media is **confirmed absent**: a `200` media response carries no `Access-Control-Allow-Origin` header (probed with an `Origin` header on a client logo; only the header was inspected).
3. The About "Scale & credentials" section still renders **Lorem Ipsum** from `locales/en.json` and `ar.json` (title and description). This is a static-locale problem, not CMS content (PQA-012).

---

## B. Full website integration coverage matrix

Legend. Status (primary first; further relevant statuses follow): `CONNECTED` mounted UI consumes CMS data · `PARTIAL` some elements CMS, others static · `BACKEND_BLOCKED` no WordPress contract · `CONTENT_PENDING` contract works, live content missing or wrong · `FRONTEND_DEFECT` · `NOT_APPLICABLE` (no business content).
Verification: **U** unit test (Vitest) · **E** Playwright against CMS stub · **L** read-only live CMS probe 2026-11-11 · **C** code read only · **N** not verified here. "CONNECTED" was granted only after confirming that the mounted component receives CMS data (page passes the loader result, or the component calls the loader), not because a loader exists.
Owner: BE Backend · CT Content Team · FE Frontend · DS Designer · IT IT/DevOps · PM PM/Client.

| # | Page | Section | CMS source | Status | Contract gap | Content gap | Verification | Owner |
|---|------|---------|------------|--------|--------------|-------------|--------------|-------|
| 1 | Home | Hero (headline, copy, CTAs, photo) | none (`HomeV1.hero`) | BACKEND_BLOCKED | BE-01 | n/a | C, E | BE |
| 2 | Home | Hero stats rail (22 yrs, 68, 400+, 6M+) | none | BACKEND_BLOCKED, CONTENT_PENDING | BE-02 | figures unverified (CT-06) | C, E | BE |
| 3 | Home | Clients logos | `clients` | CONNECTED, CONTENT_PENDING | order/type: BE-04 | AR no logos, no WPML link, alt text, low-res, duplicates | U, E, L | CT |
| 4 | Home | Why Trust | none (`HomeV1.whyTrust`) | BACKEND_BLOCKED | BE-03 (scope decision PM-04) | n/a | C | BE |
| 5 | Home | What we do | `solutions` (title, summary, icon) | PARTIAL, CONTENT_PENDING | section copy: BE-03 ("Eight capabilities" wrong when count is not 8) | identical summaries, AR 3/8 | U, E, L | BE |
| 6 | Home | Industries rail | `industries` | PARTIAL, CONTENT_PENDING (clip fixed, FE-02 resolved; large-count design review DS-10) | section copy: BE-03 | duplicate EN record, AR 3/7, AR placeholder images | U, E, L | FE |
| 7 | Home | What changes | none | BACKEND_BLOCKED | BE-03 (PM-04) | n/a | C, E | BE |
| 8 | Home | Partners marquee | none (static logo files) | BACKEND_BLOCKED | BE-04 | partner logos to classify (CT) | C, U | BE |
| 9 | Home | Three ways | none | BACKEND_BLOCKED | BE-03 (PM-04) | n/a | C | BE |
| 10 | Solutions | Hero (index rail + copy) | `solutions` titles + hub `hero` | CONNECTED, CONTENT_PENDING (Slice 14) | BE-08 delivered 2026-11-15 | hub hero empty EN and AR; no h1 until filled | U, E, L | CT |
| 11 | Solutions | Catalogue cards | `solutions` (`serviceFamily`, `serviceHeadline`, `serviceSummary`, `menuOrder`) | CONNECTED, CONTENT_PENDING (icons fixed for PNG, FE-01 resolved) | BE-08 delivered | family/headline/summary empty, `menuOrder` unset, pillar copy on 7 EN + 3 AR, same photo/icon, AR no photo, CTA URLs 404 | U, E, L | CT |
| 12 | Solutions | Managed Branch & Retail page | none (static, EN only); catalogue renders a published CMS record dynamically (Slice 14) | BACKEND_BLOCKED (page body) | BE-08 (record published by Content, page body fields) | no Arabic, record not yet published | C, E | BE |
| 13 | Solutions | Partner CTA band | hub `partnerCta` | CONNECTED, CONTENT_PENDING (Slice 14) | BE-11 delivered | empty EN and AR; band hidden | U, E, L | CT |
| 14 | Solutions | FAQ | hub `faq` | CONNECTED, CONTENT_PENDING (Slice 14) | BE-11 delivered | empty EN and AR; section hidden | U, E, L | CT |
| 15 | Solutions | Clients | `clients` | CONNECTED, CONTENT_PENDING | BE-04 | same as #3 | U, E, L | CT |
| 16 | Industries | Hero | `industries` + hub `hubIntro`, `hubHeadingLead/Accent` | CONNECTED, CONTENT_PENDING (Slice 14) | BE-09 delivered | headline pair and `hubIntro` empty EN and AR | U, E, L | CT |
| 17 | Industries | "How does CX differ" block | hub `differ` | CONNECTED, CONTENT_PENDING (Slice 14; Slice 15: `items` mapped but not rendered, no approved list slot, Designer approval required) | BE-11 delivered | empty EN and AR; block hidden | U, E, L | CT |
| 18 | Industries | Sectors (cards) | `industries` (`industryHeadline`, `sectorIcon`, `menuOrder`) + hub heading | CONNECTED, CONTENT_PENDING (Slice 14) | BE-09 delivered | headline/icon empty, `menuOrder` unset, `BBB` heading, duplicate record, 10 CTA URLs on CMS host, AR 3/7, WPML mismatch | U, E, L | CT |
| 19 | Industries | Closing CTA band | hub `cta*` | CONNECTED, CONTENT_PENDING | none | all hub CTA fields empty, band hidden | U, E, L | CT |
| 20 | Industries | FAQ | hub `faq` | CONNECTED, CONTENT_PENDING (Slice 14) | BE-11 delivered | empty EN and AR; section hidden | U, E, L | CT |
| 21 | Industries | Clients | `clients` | CONNECTED, CONTENT_PENDING | BE-04 | same as #3 | U, E, L | CT |
| 22 | Case Studies | Hero (headline + intro + movement rows) | hub `hubHeading` + `hubHeadingAccent`, hub intro, `caseStudies` | CONNECTED, CONTENT_PENDING (Slice 15) | BE-10 delivered | headline accent, hub intro empty; `hubHeading` is still the test value "AAA"; rows need real `featuredResult` + `resultMetric` | U, E, L | CT |
| 23 | Case Studies | Chapters | `caseStudies` (`approachRows`, `results[].unit`, `menuOrder`) | CONNECTED, CONTENT_PENDING (Slice 15) | BE-10 and `menuOrder` delivered | `approachRows`, `unit` and `menuOrder` empty on every record; templates `[...]`, duplicates, AR English/templates, WPML mismatch | U, E, L | CT |
| 24 | Case Studies | Closing CTA band | hub `cta*` | CONNECTED, CONTENT_PENDING | none | hub CTA fields empty, `hubHeading` = "AAA" | U, E, L | CT |
| 25 | About | Hero | none | BACKEND_BLOCKED | BE-05 | n/a | C, E | BE |
| 26 | About | Who we are | none | BACKEND_BLOCKED | BE-05 | n/a | C | BE |
| 27 | About | Accountability | none | BACKEND_BLOCKED | BE-05 | n/a | C | BE |
| 28 | About | Scale | none | BACKEND_BLOCKED, CONTENT_PENDING | BE-05 | Lorem Ipsum heading/description; figures need Client sources (CT-05) | C | BE |
| 29 | About | Credentials | none | BACKEND_BLOCKED, CONTENT_PENDING | BE-05 | placeholder content (PQA-012) | C | BE |
| 30 | About | Vision | none | BACKEND_BLOCKED | BE-05 | n/a | C | BE |
| 31 | About | Capability | none | BACKEND_BLOCKED | BE-05 | n/a | C | BE |
| 32 | About | Leadership | none | BACKEND_BLOCKED | BE-05 | board content (PM/Client) | C | BE |
| 33 | About | Company documents | `aboutSettings.companyProfile(Ar)` | CONNECTED, CONTENT_PENDING | none | one test PDF in both slots | U, E, L | CT |
| 34 | About | Closing CTA | none | BACKEND_BLOCKED | BE-05 | n/a | C | BE |
| 35 | Careers | Hero | none | BACKEND_BLOCKED | BE-06 | n/a | C | BE |
| 36 | Careers | Capability | none | BACKEND_BLOCKED | BE-06 | n/a | C | BE |
| 37 | Careers | Learn / Why join | none (`benefits[]` unsplittable) | BACKEND_BLOCKED | BE-06 | n/a | C, E | BE |
| 38 | Careers | Traits | none | BACKEND_BLOCKED | BE-06 | n/a | C | BE |
| 39 | Careers | Vacancies | `careers` | CONNECTED, CONTENT_PENDING | none | placeholders on 4 records, AR 2 records missing location/discipline; Apply disabled (no destination) | U, E, L | CT |
| 40 | Careers | Closing CTA ("Don't see your fit?") | none | BACKEND_BLOCKED | BE-06 | Talent Network destination (PM-02) | C | BE |
| 41 | Blog / Insights | Insights page: Formats cards | `insights` | CONNECTED, CONTENT_PENDING | reading time: BE-14 | AR has 0 insights (empty state, no static) | U, E, L | CT |
| 42 | Blog / Insights | Insights page: Hero, Callout, Themes, Proof, Featured proof, CTA | none (editorial locale copy) | BACKEND_BLOCKED | PM-04 scope decision | AR CTA labels are English placeholders (PQA-010) | C, E | PM |
| 43 | Blog / Insights | Blog listing (`/blog`) | `insights` (article type) | CONNECTED, CONTENT_PENDING | none | featured article not approved; Figma needs 6 cards (PQA-017) | U, E | CT |
| 44 | Blog / Insights | Blog article (`/blog/[slug]`) | CMS `posts` (0 records live) + locale posts | PARTIAL, CONTENT_PENDING | author field, reading time: BE-14; BLK-1/2 | no CMS posts; static posts carry business content in locale files | U, E, L | BE |
| 45 | Blog / Insights | Insight article (`/insights/[slug]`) | `insights` | CONNECTED | none | EN only (10 records) | U, E, L | CT |
| 46 | Contact | Hero + sidebar contact details | `siteGlobal` | CONNECTED | none | verify email/phone values | U, E, L | CT |
| 47 | Contact | Route cards | none (UI labels) | NOT_APPLICABLE | none | none | C | FE |
| 48 | Contact | Form (service/project/vendor) | submission API; service list from locale | PARTIAL, FRONTEND_DEFECT (static service list, FE-05) | none | submissions disabled by guard | U, E (stub), N (real) | FE |
| 49 | Header / Footer | Header menu + CTA | `menuItems` HEADER, `siteGlobal` CTA | CONNECTED | none | none found | U, E, L | CT |
| 50 | Header / Footer | Footer menus, tagline, social, contact | `menuItems` FOOTER, `siteGlobal` | CONNECTED, CONTENT_PENDING | none | links to section roots, vendor link lacks `?route=vendor` | U, E, L | CT |
| 51 | Header / Footer | Legal strip | `menuItems` LEGAL | CONNECTED | none | none found | U, E, L | CT |
| 52 | Legal | Privacy Policy | `pages` | CONNECTED, CONTENT_PENDING | none | AR text needs client approval | U, E, L | CT |
| 53 | Legal | Terms and Conditions | `pages` | CONNECTED, CONTENT_PENDING | none | AR text needs client approval | U, E, L | CT |
| 54 | SEO / Settings | Site settings (contact, tagline, social, header CTA) | `siteGlobal` | CONNECTED | none | none | U, E, L | CT |
| 55 | SEO / Settings | Default social image and root metadata | SEO default image | CONNECTED | none | verify image per locale | U, E | CT |
| 56 | SEO / Settings | Per-page title and description | none (locale files) | BACKEND_BLOCKED | per-page SEO contract (PM-04) | n/a | C | BE |
| 57 | SEO / Settings | Sitemap (insights entries) | `insights` + static routes | PARTIAL | BE-14 (BLK-3 confirm) | CMS blog posts absent | U | BE |

### Coverage percentages and denominators

Computed from the matrix above by primary status (first status in the cell). Row 47 is `NOT_APPLICABLE` and excluded from the CMS-scope denominator.

| Metric | Count | Denominator | Percent |
|--------|-------|-------------|---------|
| Mounted user-visible sections in matrix (all pages) | 57 | n/a | n/a |
| CMS-scope sections (excludes NOT_APPLICABLE) | 56 | 57 | 98.2% |
| Primary status CONNECTED (mounted UI consumes CMS; may still have content gaps) | 18 | 56 | 32.1% |
| Primary status PARTIAL (some elements CMS, some static) | 11 | 56 | 19.6% |
| CONNECTED or PARTIAL (any CMS consumption) | 29 | 56 | 51.8% |
| Primary status BACKEND_BLOCKED (no WordPress contract) | 27 | 56 | 48.2% |
| CONNECTED with no other open issue (status exactly CONNECTED) | 6 | 56 | 10.7% |
| Sections also flagged CONTENT_PENDING (any primary) | 23 | 56 | 41.1% |
| Sections also flagged FRONTEND_DEFECT (only Contact form, FE-05; Home rail and Solutions icons resolved in `08eb04d`) | 1 | 56 | 1.8% |

Per page, sections CONNECTED+PARTIAL / total: Home 3/9 · Solutions 3/6 · Industries 4/6 · Case Studies 3/3 · About 1/10 · Careers 1/6 · Blog/Insights 4/5 · Contact 2/3 (1 is NOT_APPLICABLE) · Header/Footer 3/3 · Legal 2/2 · SEO/Settings 3/4.

These percentages measure *wiring coverage*, not content readiness. Only the "exactly CONNECTED" line is free of known open issues, and even those are subject to the P0/P1 content items in section D.

### Remaining static business-content sources (should be CMS-managed, or explicitly decided otherwise)

| Source | Location | Verified | Note |
|--------|----------|----------|------|
| Homepage hero, stats, Why Trust, What Changes, Three Ways | `locales/*.json` `HomeV1.*` | C | PM-04, BE-01/02/03 |
| Home Partners logos | `components/sections/home/partners.tsx` (static files) | C | BE-04 |
| About page body (9 sections) | `locales/*.json` `AboutPage.*` | C | BE-05 |
| Careers page body (5 sections) | `locales/*.json` `CareersPage.*` | C | BE-06 |
| Managed Branch & Retail page body | `locales` `SolutionsPage.managedBranch.*` | C | BE-08 |
| Page eyebrows, index labels, status lines, hero "Talk to an expert" button (UI labels, not editorial) | `locales` `SolutionsPage.*`, `IndustriesPage.*` | n/a | none |
| ~~Case Studies hero headline~~ | resolved in Slice 15 (hub `hubHeading` + `hubHeadingAccent`). The old `CaseStudiesPage.hero.titleLead/titleAccent` locale keys are no longer used by this page; the Insights "proof" block still reuses the Arabic copy | C | none |
| Insights page editorial sections, Blog static posts | `locales` `Insights.*`, `Blog.posts` | C | PM-04; static posts have inconsistent dates (PQA-009) |
| Contact form service dropdown | `Solutions.items` in `locales` | C | FE-05 |
| Per-page meta titles and descriptions | locale files via `generateMetadata` | C | PM-04 |

Decorative assets (not editable business content, not a gap): hero and band background videos, Home background art and dial, glow and constellation graphics, section icons in `/assets/solutions/s*.svg` (decorative on Industries), route-card UI labels, button and state labels.

---

## C. Backend Developer — Priority Requirements

Grouped in the suggested implementation order. IDs and contract detail are those of the detailed table below; original IDs and priorities are unchanged except BE-12 (P1 to P3 conditional, see its row). "Missing" means a WordPress contract is absent; unfilled content is in section D.

| Order | ID | Pri | Affected page / section | Missing field, type or relationship | Required behavior | Current Backend dependency | Expected frontend integration after delivery |
|---|----|-----|------------------------|-------------------------------------|-------------------|----------------------------|-----------------------------------------------|
| 1 | BE-01 | P1 | Home hero | Home options page (headline lead/accent, description, image + alt, two CTAs, EN + AR) | readable via GraphQL per locale, no EN fallback | none | `lib/home` loader; `home-1/hero.tsx` reads CMS |
| 1 | BE-02 | P1 | Home stats rail | ordered company facts `{value, unit?, label}` | 4 entered rows, not computed | Client-verified figures (CT-06) | stats component reads CMS |
| 1 | BE-03 | P1 | Home section headings; Why Trust / What Changes / Three Ways if PM-04 says CMS-managed | optional eyebrow/title/description per section | per-locale strings | PM-04 scope decision | sections read CMS; "Eight capabilities" no longer hard-coded |
| 2 | BE-05 | P1 | About (9 sections) | About options model: hero, who-we-are, accountability, scale, credentials, vision, capability, leadership, closing CTA | EN + `*Ar` groups; repeaters per detailed table | board/scale content from Client | one loader, nine components |
| 3 | BE-06 | P1 | Careers hero, Why join, Traits, closing CTA | page-level `careersSettings`; `benefits[] {benefitTitle, benefitDescription}`; traits | one source per language, not per vacancy | portal destination (PM-02) | five sections read CMS |
| 4 | BE-04 | P1 | Home Partners; Clients rows | `clientType` (or `partners` type), `displayOrder`, optional `row` | classification never inferred from names | none | Partners band reads CMS; static files removed |
| 4 | BE-07 | P1 | Clients (AR), Industries, Case Studies, Solutions | confirm WPML `translations` is populated and exposed on every type (empty for all clients) | EN to AR links resolvable | CT-09 (the links) is Content's part | existing AR logo fallback starts working |
| 5 | BE-08 | P1 | Solutions hero, rail, catalogue, Managed Branch | `serviceFamily`, `serviceHeadline`, `serviceSummary` (or confirm `heroSupportingDescription`), hub hero group, ninth service record with AR | per language | none | rail line, card headline, hero copy, Managed Branch from CMS |
| 6 | BE-09 | P1 | Industries cards and hero | `industryHeadline`, `sectorIcon`, hub `hubHeadingLead/Accent` | per language | none | cards and H1 read CMS |
| 7 | BE-10 | P1 | Case Studies hero, chapters | `hubHeadingAccent`, `approachRows[] {label,text}`, `results[].unit` | per language | decision on showing `before` | headline, labelled rows, unit word rendered |
| 8 | BE-11 | P1 | Solutions Partner CTA + FAQ; Industries FAQ + Differ | reusable `faq[]` and `ctaBand` groups on page options | EN + `*Ar` | none | FAQ/CTA components read CMS |
| 8 | BE-15 | P2 | Clients, Solutions, Industries, Case Studies | explicit order (`menu_order` exposed or `displayOrder`) | stable manual order | none | CMS order already respected |
| 8 | BE-14 | P2 | Insights / Blog | reading time, author, WPML proof for `posts`, post lookup limit | per BLK-1/2 | PM-05 scope | cards and article header |
| 8 | BE-13 | P0 | all forms | Turnstile secret, enforcement, confirmed rejection payload | activate only after the frontend site key is deployed | IT-03, IT-05 | none (frontend ready) |
| 8 | BE-12 | P3 conditional | Solutions icons | CORS header on uploads, only if SVG icons are used | see detailed row | none today | none for PNG |
| 8 | BE-16 | P3 | Case Studies | `industrySectors` filter | only if a filter is designed | none | none |

### Detailed contract table

Proposals are labelled **Proposal**. Nothing here is an API that exists today. "Existing" = verified by the slice handoffs or the live probe.

| ID | Pri | Affected page/component | Existing capability | Exact missing capability | Proposed contract (Proposal) | Why required by the approved design | Frontend dependency |
|----|-----|-------------------------|---------------------|--------------------------|------------------------------|--------------------------------------|---------------------|
| BE-12 | P3 | Solutions catalogue icon; any `mask-image` use | media served 200 | `Access-Control-Allow-Origin` on `/wp-content/uploads/` (verified absent). **No longer a launch blocker** for the current PNG icons since `08eb04d` (same-origin Next image URL). Needed only if CMS icons become SVG (Next does not optimize SVG, so `CmsIcon` keeps the original URL and the mask is dropped again) | conditional: add CORS header for the frontend origins before any SVG icon is uploaded (P1 in `9794602`, lowered on evidence) | Icons are CSS masks; masks need CORS unless proxied | none for PNG; SVG icons need this header |
| BE-01 | P1 | Home hero | none (`pages` = legal + Sample Page; `siteGlobal` = contact/footer only) | Home hero model | ACF options page "Home Settings" (EN group + `*Ar` group): `heroHeadlineLead`, `heroHeadlineAccent`, `heroDescription`, `heroImage`+`heroImageAlt`, `primaryCtaLabel/Url`, `secondaryCtaLabel/Url` | Two-run headline, copy, photo, two CTAs are all in the approved hero | New `lib/home` loader + `home-1/hero.tsx` wiring |
| BE-02 | P1 | Home stats rail | none | Ordered company facts | repeater (4 rows in design): `value`, `unit?`, `label` (EN/AR) | Four stats are in the approved rail; values are entered, not derived from record counts | stats component wiring |
| BE-03 | P1 | Home section headings; Why Trust / What Changes / Three Ways (if PM-04 says CMS-managed) | none | Section copy | optional `eyebrow`, `title`, `description` per Clients, What we do, Industries, Why Trust, What Changes, Partners, Three Ways | "Eight capabilities" is hard-coded and wrong when the count differs (AR has 3) | wiring per section |
| BE-04 | P1 | Home Partners; Clients rows (all pages) | `Client`: title, slug, featuredImage, date, language | classification, order, row; `translations` | `clientType` select (`client`/`partner`) or `partners` post type; `displayOrder` number; optional `row` (1/2) | Partners and Clients are two bands; neither may be inferred from names | Partners band reads CMS; remove static files |
| BE-07 | P1 | Clients (AR), Industries, Case Studies, Solutions | `translations` field exists on `Client` | `Client.translations` returns empty for all 18 EN + 2 AR; confirm this is data, not a WPML configuration gap, and that `translations` is exposed on every type | confirm WPML translation groups and field exposure per type | AR logo fallback and EN/AR pairing depend on it | none (fallback already implemented) |
| BE-05 | P1 | About: Hero, Who we are, Accountability, Scale, Credentials, Vision, Capability, Leadership, Closing CTA | only `aboutSettings.companyProfile(Ar)` | whole page content model | ACF options "About Settings" (EN + `*Ar`): hero (eyebrow/title/description + video/poster), who-we-are (heading, paragraphs, highlights, image), accountability (heading, intro, repeater), scale repeater `{value,label}`, credentials repeater `{title,issuer,description,logo}`, vision (heading, statement, pillars), capability (heading, intro, repeater), leadership repeater `{name,role,bio,photo}`, CTA label/url pairs. See [about handoff](../backend/about-cms-handoff.md) | each section is in the approved design | one loader + 9 component wirings |
| BE-06 | P1 | Careers hero, Why join, Traits, CTA | vacancy-level `careersCoreContent` (headline, cultureStatement, benefits[] strings, employeeVoices, portal*) | page-level source; split benefits; traits; CTA band | options page `careersSettings` (EN + `*Ar`) with hero fields, `benefits[] {benefitTitle, benefitDescription, icon?}`, `traits[]`, closing CTA label/url | page copy currently repeats per vacancy and disagrees between records; designed cards need title + description | wiring of 5 sections |
| BE-08 | P1 | Solutions hero, rail, catalogue, Managed Branch | `solutions` (title, `heroSupportingDescription`, icon, problemStatement, services[], image, ctaLabel/Url) | `serviceFamily`, `serviceHeadline`, `serviceSummary` (or confirmation that `heroSupportingDescription` is the card summary), hub hero group, ninth service record | add fields `serviceFamily`, `serviceHeadline`, `serviceSummary`; Solutions hub group `heroTitleLead`, `heroTitleAccent`, `heroDescription`, CTAs (+`*Ar`); create Managed Branch & Retail as a record with AR | rail line, bold card headline, hero copy and the ninth service are in the design | catalogue + hero wiring; managed-branch page to CMS |
| BE-09 | P1 | Industries cards, hero, Differ | `industries` (title, `industryIntro`, procurementItems, featuredImage, cta*) + hub (`hubHeading`, `hubIntro`, `cta*`) | card headline, sector icon, headline lead/accent split | `industryHeadline`; `sectorIcon` image; hub `hubHeadingLead`/`hubHeadingAccent` | designed cards have a headline and icon; hero H1 is two typographic runs | sectors + hero wiring |
| BE-10 | P1 | Case Studies hero, chapters | `caseStudies` incl. `results {measure,before,after}`, `approach` (single text), hub | `hubHeadingAccent`; approach rows; result `unit` | `approachRows[] {label,text}`; `results[].unit`; `hubHeadingAccent(+Ar)`; decide whether `before` shows | design has labelled People/Process/Technology rows and a blue unit word | chapters + hero wiring |
| BE-11 | P1 | Solutions Partner CTA, Solutions FAQ, Industries FAQ, Industries Differ | none (`securityFaqs` is per-industry security FAQ, not page FAQ) | CMS-managed FAQ and CTA sections | reusable ACF group `faq[] {question, answer}` and `ctaBand {heading, description, primaryLabel/Url, secondaryLabel/Url}` on each page options (EN + `*Ar`) | all three blocks are in the approved design and must be editable | FAQ/CTA components read the group |
| BE-15 | P2 | Clients, Solutions, Industries, Case Studies | none; CMS order = newest first | explicit order | `menu_order` exposed in GraphQL or ACF `displayOrder` | numbering `01…` and sequence are positional today | none (CMS order is already respected) |
| BE-13 | P0 | all forms | forms API integrated, guard on | Turnstile secret and enforcement; confirmed rejection payload | per [activation runbook](../backend/turnstile-activation.md): enable enforcement only after FE deploys the site key | spam protection before public forms | IT-03/IT-05 |
| BE-14 | P2 | Insights, Blog | `insights` with type/topic; `posts` empty | reading-time field; author field; BLK-1 (WPML filter proof for `posts`), BLK-2 (100-post lookup) | `readingMinutes`, `author {name, role, photo}` | PQA-009/017: designs show reading time and an author block | cards/article wiring |
| BE-16 | P3 | Case Studies | `industrySectors` filter missing on `caseStudies` | where-arg | add `industrySectors` filter | only if the page gains a filter | none today |

---

## D. Content Team action list

Every item below uses an **existing** contract or an existing locale-file string. None needs Frontend code, except where a "FE apply" note says the copy lives in a locale file because no CMS contract exists yet.

| ID | Pri | WordPress type / settings group | Task |
|----|-----|--------------------------------|------|
| CT-01 | P0 | Industries; Case Studies; Clients | Unpublish/merge duplicates: Industry id 10020 ("…Fintech 2", duplicates 9603, renders first on Home rail and `/industries`); Case Studies 10019 and 9698 (template duplicates); verify Clients "Asyad" x3 (9713, 9727, 9729) |
| CT-02 | P0 | Hubs options (Industries, Case Studies, Solutions) | Replace test values: Industries `hubHeading` "BBB" (renders as the public sectors title), Case Studies `hubHeading` "AAA"; fill Industries `hubIntro`, all hub CTA fields; fill Case Studies `hubIntro` + CTA; Solutions AR heading/intro (EN reads "Eight services", design says nine) |
| CT-03 | P0 | `ctaUrl` on Industries (10 records), Solutions (CX Operations on CMS host; 7 EN + 3 AR `/solutions/<pillar>/` that 404), Case Studies (per-record CMS origin); Menus | Enter public site paths (e.g. `/contact`). Footer "Vendor registration" (EN 9968, AR 9996) → `/contact?route=vendor`. Footer groups: point Solutions/Industries/About/Partnership links at their intended pages or anchors |
| CT-04 | P0 | About Settings: `profileEnFile`, `profileArFile` | Replace the one test PDF (`Infoline_API_Handover.docx.pdf`, in both slots) with the approved EN and AR PDFs; optionally fill headings and labels |
| CT-05 | P0 | Locale files (no CMS contract; FE apply) | About "Scale & credentials": supply approved heading, description, figures with sources and credentials; replace the Lorem Ipsum (EN and AR) |
| CT-06 | P1 | Locale files until BE-02 (FE apply) | Verify the Homepage stats (22, 68, 400+, 6M+) and About figures (e.g. "1,400+ employees") against Client-approved sources |
| CT-07 | P1 | Solutions | Replace pillar copy (7 EN + 3 AR records: `pillarLabel` "Pillar 03", quoted problem, 4 services); unique `heroSupportingDescription` per record; real photos (all EN use one `Rectangle-108.png`), per-service transparent monochrome icons (AR icon `download.png` 183x148 is opaque) |
| CT-08 | P1 | Solutions, Industries, Case Studies, Clients, Careers, Insights, hubs (AR) | Arabic completeness: Solutions 5 of 8 missing; Industries 4 of 7 missing and the sector list undecided; Case Studies AR records are English/template text; Clients AR 2 of 18, no logos; AR hubs empty; AR Careers `location`/`discipline` empty; AR Insights 0 |
| CT-09 | P1 | WPML translation links | Fix mispairs: AR Healthcare (9657) is linked to EN Banking (9603); EN "Service level up 26 points" ↔ AR "Gen-AI chatbot"; EN "A score that had not moved" ↔ AR "Cutting average handle time"; link all AR clients to EN originals |
| CT-10 | P1 | Case Studies | Fill every `[...]` template (`featuredResult`, `resultMetric`, `clientName`, `scale`, quotes, results); fix self-contradicting figures (9501); real quotes (current text contains `DEMO`); a related service on every record |
| CT-11 | P1 | Careers | Replace placeholders on EN 9707, 9706, 9625 and AR 9649 (`We empower.`, Lorem Ipsum, `benefit 1`, quote by `jo / web dev`); complete vacancy fields; remove leading tabs in benefits; confirm the application portal (PM-02) |
| CT-12 | P2 | Media library (Clients, Industries, Solutions, Careers) | Alt text for all 18 client logos, industry `featuredImage`, solution photos, `cultureImage`; replace low-res logos (≤151 px wide; smallest 86x44); replace AR placeholder/DEMO industry images; fill `employeePhoto` if the design will show it |
| CT-13 | P2 | Clients | Fix typos ("Electricty", "Centrl", "konnect-Insights."), logo/name mismatches (ids 9729, 9725, 9714), casing |
| CT-14 | P2 | Industries | Confirm intended tags (Utilities has 4 items, three records have items without description); treat `[PROOF…]` templates as empty |
| CT-15 | P2 | Locale files (FE apply) | Approved Arabic for placeholders still in `ar.json`: Insights CTA labels (PQA-010), What-changes toggle description (PQA-011), Solutions Partner CTA secondary (PQA-013), plus PQA-002/004/005/006/007/008/015/016; native review of `IndustriesPage.states.*` |
| CT-16 | P2 | Pages (legal) | Client approval of Arabic Privacy and Terms |
| CT-17 | P2 | Insights | Approve the featured article, supply six or more articles and Arabic Insights (PQA-017); fix static `Blog.posts` dates |

---

## E. Frontend action list

| ID | Pri | Type | Action | Blocked by |
|----|-----|------|--------|------------|
| FE-01 | RESOLVED | Was verified defect | Solutions CMS icons were invisible (CSS mask + no CORS). `08eb04d` adds `CmsIcon`, which resolves the URL through the same-origin `next/image` optimizer; resolved for the PNG icons now in use. **Conditional dependency:** SVG icons are not optimized by Next, keep the original URL and need CORS (BE-12, P3). The fix also relies on the image optimizer working on the target host (see IT-06; the Company Demo optimizer currently returns 400) | resolved |
| FE-02 | RESOLVED | Was verified defect | Industries rail clipping from 8 records. `08eb04d` narrows closed pills (108 to 56px) to keep the open card at its approved 488px, then scrolls horizontally beyond that; geometry unchanged up to 7 records, no record cap. Resolved for the validated layouts and counts (EN/AR, 1440/390). Designer review of the large-count scrolling is **open (DS-10)**; not labelled design-approved | DS-10 |
| FE-03 | P1 | Follow-up | Wire each BE-01…BE-11 contract once delivered (sequence in J) | BE |
| FE-04 | P1 | Potential risk | CMS failure policy: menus, Home sections and listings are omitted on CMS error (no static fallback by design); header/footer vanish during an outage. Decide last-known-good cache or accept | PM |
| FE-05 | P2 | Verified gap | Contact form service list reads static `Solutions.items`, not the CMS `solutions` records | none |
| FE-06 | P2 | Potential risk | Cache: 300 s data-cache revalidation, no on-demand revalidation webhook, so edits show within ~5 minutes | IT-09 |
| FE-07 | P2 | Potential risk | Link/anchor correctness: AR slugs are machine slugs (`*-2`) and anchors are decoded; Home links target `/solutions#cat-<slug>` and `/industries#sec-<slug>`. Covered by unit tests, not browser-walked here | CT-08 |
| FE-08 | P2 | Potential risk | Reduced motion: ticker wrapped layout and What-changes variant are tested; wrapped presentation awaits Designer | DS-04 |
| FE-09 | P2 | Deferred | PQA-021: unknown localized routes return HTTP 200 (soft 404) | PM |
| FE-10 | P3 | Cleanup | Unmounted components (`home-1/proof.tsx`, `home/partners-logos.tsx`, `careers/apply.tsx`, most `components/sections/home/*`) | none |
| FE-12 | RESOLVED | Was failing test | The 390px ticker failure was a test measurement flaw (asynchronous per-logo reads across layout shifts), not a layout defect. The test now measures all logos in one synchronous read; the stale `/S/` alt regex in the reduced-motion test was also fixed. Reduced-motion behaviour unchanged | resolved |
| FE-11 | P3 | Product decision | No detail routes for solution, industry, case study | PM |

Already resolved, not reopened: the Careers test failure and the footer empty-row defect. Resolved in `08eb04d`: FE-01, FE-02, FE-12 (kept in the table for traceability, excluded from open counts).

---

## F. Designer action list

Parity classes: **Figma parity verified** (a Figma-diff spec exists in `tests/visual/` or a designer closure report) · **Visual behaviour tested without Figma reference** · **Not verified** · **Known mismatch**. CSS-class parity alone is never claimed as pixel-perfect.

| ID | Pri | Decision / review | Class today |
|----|-----|-------------------|-------------|
| DS-01 | P2 | Footer geometry and social icon count (evidence in untracked `docs/qa/footer-slice3/` and `tests/visual/figma/footer/`; not re-evaluated here) | Not verified by this audit; decision open |
| DS-02 | P1 | CMS-driven counts versus approved layouts: Solutions 8 (design nine), Industries 7/6, AR 3, Home rail at 8+, a fifth footer group, header dropdowns (none designed) | Known design mismatch risk |
| DS-03 | P2 | Arabic and mobile references for all CMS-driven states (empty/error/partial) | Not verified; only the Arabic Build Review and Mobile Review PDFs exist |
| DS-04 | P2 | Reduced-motion logo layout (wrapped rows, centred) | Visual behaviour tested without Figma reference |
| DS-05 | P2 | Solutions, Industries, Case Studies visual parity | Visual behaviour tested without Figma reference (no Figma-diff spec); Industries and Case Studies have designer conformity reports |
| DS-06 | P2 | Active About PDF download state (visual only; cards disabled until real PDFs) | Not verified |
| DS-07 | P2 | Scroll-driven animations and responsive behaviour | Home hero, Home partners/clients and About sections have Figma-diff specs (`tests/visual`); the rest not verified |
| DS-08 | P2 | Slots with no design: Careers `employeeVoices`/`cultureImage`, Case Studies `heroImage`, Industries per-card benefit descriptions | Decision open |
| DS-09 | P2 | What-changes toggle variant (PQA-011): CTA, motion, RTL dial mirroring | Decision open |
| DS-10 | P2 | Homepage Industries rail with large CMS counts (8+ records scroll horizontally, closed pills 56px): review and approve, or set a record cap | Visual behaviour tested without Figma reference; not design-approved |

---

## G. IT / DevOps action list

| ID | Pri | Action |
|----|-----|--------|
| IT-01 | P0 | The Personal Preview was built from `4515da7`; local HEAD `b80fd3e` adds nine CMS commits (Preview is behind). Redeploy a candidate when PM approves scope |
| IT-02 | P0 | Company Demo (last audited `a7bff33`) contains none of Sprints 1-5 or the nine slices. Deploy the approved SHA with the env from [company-demo-handoff §3A](company-demo-handoff.md), guard ON |
| IT-03 | P0 | Turnstile: obtain keys, approve the domain, follow the activation order (frontend key deployed before backend enforcement) |
| IT-04 | P0 | Authorize email delivery recipients and confirm delivery |
| IT-05 | P0 | Authorized end-to-end submission per form (Contact, Service/Project, Vendor); record entry stored and email result. Not done |
| IT-06 | P1 | Company Demo `/_next/image` returns 400 (root cause unknown; checks listed in the Demo handoff §4); CMS icons now depend on this optimizer (FE-01); CORS on media (BE-12) is needed only for SVG icons |
| IT-07 | P1 | Canonical domain and `NEXT_PUBLIC_SITE_URL`; `CMS_ISOLATED` unset on Demo/Production |
| IT-08 | P1 | Keep `NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS=true` until IT-03..IT-05 complete |
| IT-09 | P2 | Optional on-demand revalidation webhook from WordPress (currently up to 5 min stale) |

---

## H. QA evidence and outstanding tests

### Historical full-suite run (HEAD `b80fd3e`, before stabilization; tracked tree clean)

| Suite | Command | Result |
|-------|---------|--------|
| ESLint | `npm run lint` | 0 errors, 6 warnings (`no-img-element` in 4 unit test files) |
| TypeScript | `npm run typecheck` | pass, no errors |
| Unit (Vitest) | `npx vitest run` | **77 files, 1312 tests passed**, 0 failed |
| Build | `npm run build:isolated` (CMS-stub endpoint) | pass |
| E2E (Playwright, CMS stub, 1 worker) | `PW_WORKERS=1 npx playwright test` with `CMS_ISOLATED=1` and the stub endpoint passed on the command line only; `.env.local` untouched | **767 passed, 1 failed, 11 skipped, 5 did not run** (784 total, 20.0 min) |

**Failure recorded in that run (now resolved):** `cms-scenarios.spec.ts:992` many-clients (18 logos) EN @390 expected 1 row, received 2. Root cause found in `08eb04d`: a test measurement flaw (see FE-12), not a layout defect. The 5 "did not run" followed that failed serial case; the 11 skipped were skipped by the specs. **A subsequent complete suite has not yet been executed**, so the figures above are historical and not a current full-suite PASS.

A first Playwright attempt was refused by the isolation guard (`.env.local` has no isolation settings); this is the guard working, not a test failure.

### Post-stabilization evidence (`08eb04d`, focused runs only)

These are targeted results, **not a new full-suite PASS**.

| Check | Result |
|-------|--------|
| Unit (Vitest) | 1314 of 1314 passed |
| TypeScript | pass |
| ESLint | 0 errors |
| Focused tests (icons, rail, ticker) | 19 passed across three consecutive runs |
| Ticker group | 5 of 5 consecutive runs passed |
| Solutions and Industries scenarios | 32 of 32 passed |
| Related Chromium regression tests | 107 of 107 passed |

Still outstanding: a complete Playwright run (chromium + cms-scenarios) on the release SHA, the Figma-diff suite and live Preview QA.

### Not executed / not available

- Figma-diff visual suite (`npm run test:visual`, `tests/visual/**`): **not executed**; it needs Figma reference caches and was out of the requested scope. Parity statements in section F come from existing designer reports, not from this run.
- Live CMS Preview QA (deployed Preview/Demo reading the real CMS): **not performed**; nothing is deployed from `b80fd3e`. Kept separate from local QA by design.
- Real form submissions, real Turnstile widget, email delivery: **not performed** (forbidden by scope; open gates).

### Local versus live separation

Local implementation QA ran against the CMS stub (`tests/support/cms-stub`, loopback only; every off-origin request is aborted by the fixture). Live evidence is limited to read-only GraphQL probes and one media header probe. The two are never combined into a pass claim.

---

## I. Prioritized launch blockers

**Confirmed blockers (evidence in this report)**

| # | Blocker | Evidence | Owner |
|---|---------|----------|-------|
| 1 | Nothing from the nine slices is deployed (Preview behind, Demo older) | git history vs handoff SHAs | IT-01, IT-02 |
| 2 | Forms never verified end to end; Turnstile and email pending | Demo handoff gates 6, 7 | IT-03..05, BE-13 |
| 3 | Test/placeholder content would render publicly (BBB, duplicates, pillar copy, DEMO images, test PDF) | live probe + slice handoffs | CT-01, CT-02, CT-04, CT-07 |
| 4 | Broken CTA destinations (CMS host, 404 paths) | slice handoffs | CT-03 |
| 5 | About Scale/Credentials show Lorem Ipsum (EN and AR) | `locales/*.json` lines 620-621 | CT-05 |

**Assumptions requiring validation (blockers only if PM confirms the scope)**

- Arabic is in launch scope → Arabic gaps (CT-08, CT-09, CT-15) become P0.
- Careers Apply must work at launch → needs PM-02 destination (now disabled).
- Homepage and About must be CMS-managed at launch → BE-01…BE-05 become P0.
- Editorial copy (Why Trust, Three Ways, Insights sections, per-page SEO) may stay developer-owned → PM-04.
- CMS Blog/WPML in launch scope (BLK-1/2) → BE-14.
- The Home statistics are accurate (CT-06) → remove or approve before launch.

---

## J. Recommended implementation sequence after Backend contracts are delivered

1. Icons: FE-01 is resolved for PNG. Only if SVG icons are planned, deliver BE-12 CORS first.
2. BE-04 + BE-07: Client type/order and WPML; wire Partners; remove static partner files; re-run the clients specs.
3. BE-01/02/03: Home Settings. Wire hero, stats, section copy. Confirm the Industries rail rule (FE-02) first.
4. BE-08/09/10: add the missing card/hero/approach/unit fields; wire; renumber nothing without BE-15.
5. BE-11: shared FAQ/CTA groups; wire Solutions and Industries.
6. BE-05 About, then BE-06 Careers; remove the matching locale copy only after Content has filled both languages.
7. Content Team clears section D in parallel; re-run live read-only probes and the counts in section B.
8. Deploy a new Preview, run live Preview QA, then the IT gates (Turnstile order, authorized form E2E).
9. Final Designer pass on Arabic and mobile with real content, then PM/Client sign-off.

---

## K. Final technical verdict

| Dimension | Verdict |
|-----------|---------|
| Engineering (existing contracts) | **ENGINEERING PARTIAL**: every available contract is wired and tested; FE-01, FE-02 and FE-12 are resolved (`08eb04d`); the static contact service list (FE-05) and other open items remain; a new complete suite run is pending |
| Backend | **BACKEND BLOCKED**: BE-01…BE-11 prevent a majority of designed sections from being CMS-managed |
| Content | **CONTENT PENDING**: live records are test/placeholder grade and Arabic is incomplete |
| Deployment | Not deployed; Preview and Demo are behind the local commits |
| Production | **NOT READY** |

---

## L. PM / Client and QA action lists

| ID | Pri | Owner | Action |
|----|-----|-------|--------|
| PM-01 | P0 | PM | Approve launch scope and release SHA (Go-Live gate 1) |
| PM-02 | P1 | PM/Client | Careers destinations (4 Apply + Talent Network) and the real application portal; or consciously defer |
| PM-03 | P1 | PM/Client | Decide the canonical domain |
| PM-04 | P1 | PM | Decide which editorial blocks are CMS-managed (Why Trust, What Changes, Three Ways, Insights sections, per-page SEO) versus developer-owned |
| PM-05 | P1 | PM | Confirm Arabic and CMS Blog/WPML are in launch scope (turns CT-08/09 and BE-14 into P0) |
| PM-06 | P0 | PM/Client | Client content approval and written go-ahead for real form submissions (Go-Live gates 7 and 10) |
| PM-07 | P2 | PM | Decide the CMS-failure policy (FE-04) |
| QA-01 | P1 | QA | Live CMS Preview QA after redeploying an approved SHA (separate from local QA) |
| QA-02 | P1 | QA | Re-run lint, typecheck, Vitest and Playwright on the release SHA after content and contracts change |
| QA-03 | P2 | QA | Run the Figma-diff visual suite with final content; add Figma-parity specs for Solutions, Industries, Case Studies |

## M. Unresolved issues by owner and priority

Open issues only, counted from the detailed tables in sections C to G and L (one row = one issue). Excluded as resolved in `08eb04d`: FE-01, FE-02, FE-12 (73 open before, 71 now). BE-12 moved from P1 to P3 (conditional on SVG icons). New open row: DS-10.

| Owner | P0 | P1 | P2 | P3 | Total |
|---|---|---|---|---|---|
| Backend | 1 | 11 | 2 | 2 | 16 |
| Content Team | 5 | 6 | 6 | 0 | 17 |
| Frontend | 0 | 2 | 5 | 2 | 9 |
| Designer | 0 | 1 | 9 | 0 | 10 |
| IT/DevOps | 5 | 3 | 1 | 0 | 9 |
| PM/Client | 2 | 4 | 1 | 0 | 7 |
| QA | 0 | 2 | 1 | 0 | 3 |
| **Total** | 13 | 29 | 25 | 4 | 71 |

## N. Test-evidence note

Counts for section H were recorded at the time of this audit and are not restated elsewhere. Prior handoffs deliberately avoided restating counts; this report records the actual run.

