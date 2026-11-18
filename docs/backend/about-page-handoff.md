# About page — CMS handoff (Slice 11)

Verified read-only against `https://cms.infoline.om/graphql` on 2026-11-18 (introspection plus one content read). No data was written.

## What is connected

Nine About sections read `aboutSettings.aboutPage` (EN) and `aboutSettings.aboutPageAr` (AR; every group suffixed `Ar`). One query (`ABOUT_PAGE`), one loader (`lib/about-page.ts`, `getAboutPageSafe`), shared by `generateMetadata` and the page; same client and 300 s data-cache revalidation as every other read, so edits appear without a rebuild. Company documents keep their own read (`lib/about-documents.ts`, Slice 8) and are unchanged.

There is **no static fallback**. An empty field omits its element; the section frame and decoration always render. Arabic never borrows English. `<main data-about-page="ok|empty|error">` reports what the CMS returned: `ok` (something filled), `empty` (answered, nothing filled), `error` (request failed; logged server-side).

| Section | CMS fields used | Rendered as |
|---|---|---|
| Hero | `eyebrow`, `title`, `description`, `poster`, `video` | eyebrow, H1, paragraph; `video` plays as the ambient backdrop, `poster` is the still (and the only image under reduced motion) |
| Who we are | `heading`, `body`, `image` | H2; every paragraph of `body` (blank line or `<p>` = new paragraph); photo split across the three windows |
| Accountability | `heading`, `intro`, `items[].title` | H2, paragraph, one pill per item |
| Scale | `heading`, `description`, `items[].value/label` | H2, paragraph, count-up figures |
| Credentials | `heading`, `description`, `items[].logo` | H2, paragraph, one badge image per item (`title`/`issuer` feed the alt text) |
| Vision | `heading`, `statement`, `pillars[].title/description` | H2 beside the accent rule; `statement` = first paragraph; each pillar = a paragraph led by its `title` in brand blue |
| Capability | `heading`, `intro`, `items[].title/description` | H2, paragraph, count-up figure (`title`) over caption (`description`) |
| Leadership | `heading`, `intro`, `members[].name/role/photo` | H2, paragraph, portraits with name and role |
| Closing CTA | `heading`, `description`, `primaryLabel/Url`, `secondaryLabel/Url` | H3, paragraph, two buttons |
| Page metadata | `hero.eyebrow`, `hero.title`, `hero.description` | `<title>` = `eyebrow — title` (page name only when both are empty); no description tag when `description` is empty |

CTA rules: a button needs a label **and** a usable URL; one without the other is left out. `/contact` and `/en/contact` become locale-aware routes; `https://`, `mailto:`, `tel:` and `#anchor` work; `#`, `javascript:`, protocol-relative and `/wp-*` paths are rejected.

Media rules: images must be http(s) on the CMS host (the only host `next/image` accepts) and an image mime type; video must be http(s) with a `video/*` mime type (or `.mp4/.webm/.ogv/.mov/.m4v`). Anything else is reported as `invalid-image` / `invalid-video` and not rendered. CMS text is always rendered as text; HTML in a field is stripped, never injected.

## Current CMS state (2026-11-18)

**Every `aboutPage` and `aboutPageAr` field is empty (null) in Production.** The About page therefore renders the frames, decoration and the fixed UI labels only, until the Content Team enters content. This is expected and is the specified behaviour, not a defect. The previous static copy is not lost: `git show 6a96fe1:locales/en.json` (and `ar.json`), key `AboutPage`, holds the wording the page shipped with. Some of it was placeholder (Scale heading/description were "Lorem Ipsum") and some English had no approved Arabic equivalent, so it must be reviewed before reuse, not pasted.

## Contract gaps — Backend

These cannot be fixed by the Content Team; each needs a schema decision.

1. **Leadership has no grouping.** The design has two boxes: Board of Directors (5) and Executive Leadership (CEO + 3), each with a label. `members` is one flat list. The frontend renders one dashed box in CMS order with no labels, and the box is omitted when there are no members. Needed: a group field per member (`board` / `ceo` / `executive`) or separate repeaters, plus whether the two labels are CMS-managed. A role string cannot be used to infer the group reliably in two languages. The Leadership Figma visual spec is `test.fixme` until this is resolved.
2. **Capability items are `{title, description}`, the design is figure + caption.** Interpreted as `title` = the figure (`80%+`), `description` = its caption (`Omanisation`). Confirm, or change the repeater to `{value, label}` like Scale. If the Content Team reads the field names literally the figures will be wrong.
3. **Headings are one string, the design colours key words.** Figma has a brand-blue accent in the "Who we are" heading ("Infoline,") and several in the Credentials heading ("ISO 9001:2015", "COPC-certified"). The frontend renders the heading in one colour. Needed: an accent field or an agreed markup convention.
4. **Seven eyebrows are not in the contract** (Who we are, Accountability, Scale, Credentials, Vision, Capability, Leadership). They stay as fixed locale labels (`AboutPage.*.eyebrow`). The Hero eyebrow *is* a CMS field. Add `eyebrow` fields if the labels should be editable.
5. **Contract fields with no place in the approved design**, not rendered: `whoWeAre.highlights`, `accountability.items[].description`, `credentials.items[].title/issuer/description` (only the badge image is drawn), `leadership.members[].bio`. Either drop them from the contract or have the designer add them.
6. **Static decorative assets with no field:** the Hero skyline photo, the Accountability ring field, the Vision composition (cut-out photo, capsule, crosses) and the closing band's footage backdrop. They are design, not business copy, and stay in the repo. If any should be editable it needs a field.
7. **Portrait treatment.** Approved portraits are SVGs with the blue disc and ring baked in. A CMS photo is a plain image, so the frontend draws the same disc (133 px) and ring (146 px, `#ABD7ED`) and crops the photo to the disc. This is an approximation of the Figma portrait, not a confirmed match; the designer should approve it.

## Content Team — outstanding (both languages unless noted)

Everything below is empty today. Enter it in **English (`aboutPage`) and Arabic (`aboutPageAr`) separately; nothing is copied across.**

- **Hero:** eyebrow, title, description (also used for the browser title and search description); poster image; background video.
- **Who we are:** heading; body (one paragraph per block); photo.
- **Accountability:** heading; intro; the statement pills (item titles; descriptions are not shown).
- **Scale:** heading; description; figures as value + label (`1,400+`, `Employees across business verticals`). Figures need approved sources. The previous heading and description were placeholders.
- **Credentials:** heading; description; one badge image per credential (see sizes). Alt text is taken from the media item's alt field, then title + issuer.
- **Vision:** heading (the long statement); statement (first paragraph); pillars: title ("Our mission") and description. A trailing colon in the title is ignored; one is added.
- **Capability:** heading; intro; items with the figure in **Title** and the caption in **Description** (until Backend decides, gap 2).
- **Leadership:** heading; intro; members in display order (name, role, photo). Until Backend adds groups, order is the only structure: Board, CEO, then executives is a sensible convention but is not enforced.
- **Closing CTA:** heading; description; primary and secondary label + URL (both parts, or the button does not show).
- **Company documents:** unchanged from Slice 8: replace the two test PDFs with the approved EN and AR profiles.

Media guidance (design-driven): hero video muted/loopable, `.mp4` or `.webm`, plus a poster; Who we are photo portrait ~1400×1737 (it is mirrored and cut into three windows); credential badges ~230×260 with transparent background as **PNG or WebP** (an SVG skips the image optimizer); portraits square, ≥ 266 px, face centred. All images must live in the WordPress media library of this site.

## Verification

Unit (vitest): `tests/unit/wp/about-page.test.ts` (mapping, EN/AR separation, media/CTA validation, empty vs error, stub states), `tests/unit/components/about-sections.test.tsx` (all nine sections, filled and empty), plus the existing WP contract, fixture-consistency, runtime-preservation and i18n suites.

E2E (Playwright, local CMS stub, production build): `tests/e2e/about/about-cms.spec.ts` (nine sections × EN/AR × 1440/390 × reduced/no-preference motion, media, video gating, scroll reveals, no overflow, no console/hydration errors), the existing About specs moved to the stub fixture, and `tests/e2e/cms/cms-scenarios.spec.ts` (ok, empty, null-acf, partial, graphql-error, malformed-shape, http-error: one fresh read, no static copy, no client refetch).

The stub fixture (`ABOUT_PAGE_FIXTURE`) is **test content**: the old static copy, kept so Figma comparisons stay meaningful. It is not Production data.
