# Careers page — CMS handoff (Slice 12)

Verified read-only against `https://cms.infoline.om/graphql` on 2026-11-18 (introspection plus one content read). No data was written.

## What is connected

The editorial sections of `/[locale]/careers` read `careersSettings.careersPage` (EN) and `careersSettings.careersPageAr` (AR; every group suffixed `Ar`). One query (`CAREERS_PAGE`), one loader (`lib/careers-page.ts`, `getCareersPageSafe`), shared by `generateMetadata` and the page; same client and 300 s data-cache revalidation as every other read, so edits appear without a rebuild.

The **vacancies table is unchanged**: it keeps its own query (`CAREERS`, Slice 1/8) and loader (`lib/careers-vacancies.ts`). **Apply stays disabled**: no application form, CV upload, submission or Turnstile is activated, and a vacancy's `portalUrl` is not wired to any page CTA.

There is **no static fallback**. An empty field omits its element; section frames and decoration always render. Arabic never borrows English. `<main data-careers-page="ok|empty|error">` reports what the CMS returned: `ok` (something filled), `empty` (answered, nothing filled), `error` (request failed; logged server-side).

| Section | CMS fields used | Rendered as |
|---|---|---|
| Hero | `eyebrow`, `title`, `description`, `image` | eyebrow, H1, paragraph; `image` is the full-bleed photo under the ink wash (the approved decorative backdrop stays when no image is set) |
| Capability | `heading`, `intro`, `items[].title/description` | H2, paragraph, count-up figure (`title`) over caption (`description`) |
| Why join | `heading`, `intro`, `benefits[].benefitTitle`, `benefits[].icon` | H2, paragraph, one scroll-stack card per benefit: its title, with the icon tinted to the card colour |
| Traits | `heading`, `items[].title` | H2, one outlined pill per item |
| Closing CTA | `heading`, `description`, `primaryLabel/Url`, `secondaryLabel/Url` | H3, paragraph, two buttons |
| Page metadata | `hero.eyebrow`, `hero.title`, `hero.description` | `<title>` = `eyebrow — title` (page name only when both are empty); no description tag when `description` is empty |

CTA rules: a button needs a label **and** a usable URL; one without the other is left out. `/contact` and `/en/contact` become locale-aware routes; `https://`, `mailto:`, `tel:` and `#anchor` work; `#`, `javascript:`, protocol-relative and `/wp-*` paths are rejected (same rules as About).

Media rules: images must be http(s) on the CMS host (the only host `next/image` accepts) and an image mime type; anything else is reported as `invalid-image` and not rendered. CMS text is always rendered as text; HTML in a field is stripped, never injected.

Fixed UI labels that stay in the locale files (not CMS fields): the three section eyebrows (Capability, Why join, Traits), the hero "View open roles" button, the "Ready for your next role?" glass block, the vacancies table and the (disabled) apply UI.

## Current CMS state (2026-11-18)

**Every `careersPage` and `careersPageAr` field is empty (null) in Production.** The Careers page therefore renders frames, decoration and the fixed UI labels only until the Content Team enters content. This is expected and is the specified behaviour, not a defect, and not a missing contract.

Visual impact of the empty state:

- **Hero**: ink wash, glow, decorative backdrop and the "View open roles" button; no eyebrow, no H1, no paragraph. The page then has **no H1** until a title is entered.
- **Capability**: light band with only the "Omani capability" eyebrow; no heading, intro or figures.
- **Why join**: dark panel with only its eyebrow, then straight to the glass "Ready for your next role?" block; no cards (the stack is omitted entirely).
- **Traits**: the eyebrow only; no pills.
- **Closing band**: the footage-backed dark panel renders **empty** (no text, no button) until a heading/description/button is entered.

The previous static copy is not lost: `git show 468c4c2:locales/en.json` (and `ar.json`), key `CareersPage`, holds the wording the page shipped with. It was approved Figma copy, but the Omanisation figures are year-stamped ("45 Omanis promoted in 2026") and some English has no reviewed Arabic equivalent, so it must be reviewed before reuse, not pasted.

## Contract gaps — Backend / Design (not Content Team)

1. **Capability items are `{title, description}`, the design is figure + caption.** Interpreted as `title` = the figure (`80%+`), `description` = its caption. Confirm, or change the repeater to `{value, label}` (as already requested for About Capability). If the Content Team reads the field names literally the figures will be wrong.
2. **`whyJoin.benefits[].benefitDescription` has no design slot.** The approved card is icon + one 28 px line. Not rendered. Designer decision: add a description line to the card, or drop the field.
3. **`traits.intro` and `traits.items[].description` have no design slot.** The approved section is eyebrow + heading + pills. Not rendered. Same decision as above.
4. **Traits have no icon field**, but each approved pill carries a glyph. The six approved glyphs are drawn as decoration in list order (cycling after six), so a glyph does **not** relate to its label. Needed: an `icon` field per trait (as `benefits[].icon` has), or a decision to drop the glyphs.
5. **Three eyebrows are not in the contract** (Capability, Why join, Traits). They stay as fixed locale labels. Add `eyebrow` fields if they should be editable. The Hero eyebrow *is* a CMS field.
6. **The "Ready for your next role?" glass block has no CMS source.** The contract has one closing CTA, which feeds the band at the foot of the page ("Don't see your fit?"). The glass block (title, description, a "View Careers" link to `#vacancies` and a disabled "Join Our Talent Network" button) stays fixed static UI in the locale files. If it should be editable, or if it was meant to be the closing CTA, Backend/Design must say which. The talent-network destination is still unconfirmed, so the button stays disabled.
7. **The vacancies section carries its own static note** ("Don't see your fit? Reach out anyway…", `CareersPage.vacancies.note`), which repeats the closing CTA's message. It is part of the unchanged vacancies section and was left alone; it needs a decision once the closing CTA is real (keep, move into the CMS, or drop).
8. **Hero image treatment.** The image sits under an `ink/85` wash with a blue glow, so the photo must tolerate a heavy dark overlay and a centre-weighted crop (`object-cover`). The previous asset was an SVG placeholder (`hero-bg.svg`), so the approved photographic look has not been confirmed with a real CMS photo; the designer should check the first real upload.

## Content Team — outstanding (both languages unless noted)

Everything below is empty today. Enter it in **English (`careersPage`) and Arabic (`careersPageAr`) separately; nothing is copied across.**

- **Hero:** eyebrow, title, description (also used for the browser title and search description); background photo (alt text optional, the image is decorative).
- **Capability:** heading; intro; items with the figure in **Title** (`80%+`) and the caption in **Description** (until Backend decides, gap 1). Three items fill the approved three-column band; other counts flow in equal columns. Figures need approved sources.
- **Why join:** heading; intro; benefits in display order: **benefit title** (one line, ≤ ~60 characters fits the card) and an **icon** per benefit. The icon is tinted to the card colour, so use a single-colour SVG/PNG with transparency (≈ 72 × 72 px or larger). **PNG or WebP is preferred over SVG** (an SVG skips the image optimizer). Four benefits fill the approved stack; the description is not shown (gap 2).
- **Traits:** heading; one item per trait: **Title** (shown on the pill). Intro and descriptions are not shown (gap 3).
- **Closing CTA:** heading; description; primary and secondary label + URL (both parts, or the button does not show). Suggested: primary → `/contact`, secondary → an on-site route or `#vacancies`. **Do not use the vacancy `portalUrl`**; a real application destination needs Client confirmation.
- **Arabic:** every field above again in Arabic. No translation was invented; none of the old Arabic copy is reused automatically.
- **Vacancy records** (separate, from Slice 8): unchanged outstanding items in `careers-cms-handoff.md`.

All images must live in the WordPress media library of this site.

## Verification

Unit (vitest): `tests/unit/wp/careers-page.test.ts` (all five groups, EN/AR separation, empty vs partial vs error, media and CTA validation, stub states), `tests/unit/components/careers-sections.test.tsx` (every section, filled and empty; disabled talent button; unused fields stay out), plus the updated WP contract, fixture-consistency, runtime-preservation and i18n suites.

E2E (Playwright, local CMS stub, production build): `tests/e2e/careers/careers-cms.spec.ts` (five groups × EN/AR × 1440/390 × reduced/no-preference motion, hero photo and card-icon media, vacancies regression, Apply disabled, no overflow, no console/hydration errors), the existing Careers specs moved to the stub fixture, and `tests/e2e/cms/cms-scenarios.spec.ts` (ok, empty, null-acf, partial, graphql-error, malformed-shape, http-error: one fresh read, no static copy, no client refetch).

The stub fixture (`CAREERS_PAGE_FIXTURE`) is **test content**: the old static copy (English and Arabic), kept so Figma/heading comparisons stay meaningful, with the four old card icons rasterised by the stub. It is not Production data.

**Figma:** no Careers visual/Figma reference spec exists in the repo (`tests/visual/figma/` has About, Home, Insights and Footer only). The existing node-linked heading-typography checks for Careers (`tests/e2e/typography/section-headings.spec.ts`, nodes 406:4653, 406:4611, 406:4585, 406:4542, 406:4670) still pass against the fixture. A pixel-level Careers Figma comparison has not been run.
