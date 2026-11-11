# Navigation menus: CMS integration and Content Team handoff (Slice 2)

Header, Footer and Legal menus are read from WordPress (`menuItems(where: {location})`).
Locations: `HEADER`, `FOOTER`, `LEGAL` for English and `HEADER___AR`, `FOOTER___AR`,
`LEGAL___AR` for Arabic. Code: `lib/navigation.ts` (loader), `lib/menu-model.ts`
(URL classification, tree), `components/layout/menu-link.tsx`.

## Rendering rules

- URLs are relative and locale-free in the CMS; the frontend adds `/ar` once. A leading
  `/en` or `/ar` in a CMS URL is stripped, never doubled.
- Absolute URLs on the CMS or site host become internal paths. `wp-admin`, `wp-content`,
  `wp-json` and similar paths are rendered as plain text, never linked.
- Other `http(s)` URLs open in a new tab; `mailto:` and `tel:` stay in place.
- `#fragment` stays a same-page anchor. A bare `#`, an empty or invalid URL renders as
  non-navigating text with the same look.
- Footer: top-level items are column titles, their children the column links. Header and
  Legal use top-level items only.
- Empty menu (Content Team gap) and failed request both render no menu, no static
  fallback. The element carries `data-nav-status="ok|empty|error"` (footer legal:
  `data-legal-status`); failures are also logged on the server (`[navigation] ...`).

## Observed on production (2026-11-11)

Header 6, Footer 20 (4 groups + 16 links), Legal 2 per language. All counts are
observations; the code does not depend on them.

## Open content items

1. **Footer "Vendor registration"** (EN id 9968, AR id 9996) points to `/contact`.
   The previous site linked `/contact?route=vendor`, which pre-selects the vendor
   enquiry route. Update the CMS URL to `/contact?route=vendor`.
2. **Footer group links all point at section roots.** Solutions (4 links) all go to
   `/solutions`, Industries (4) to `/industries`, "About" and "Leadership" both to
   `/about`, "Partnership inquiry" and "Contact us" both to `/contact`. Link to the
   intended pages or anchors when they exist.
3. **Footer group titles use `#`** (4 per language). Correct for the approved
   design (titles are not links); no action needed unless a title should link.
4. **Inconsistent labels between EN and AR menus** are not errors, but note the footer
   uses "Case studies" (lowercase s) while the header uses "Case Studies".
5. Hierarchy: the approved Figma header has no dropdowns. If the Content Team adds
   child items under a header item they will NOT render (top level only); report
   to design before enabling dropdowns.
6. Footer is laid out as a 4-column grid; a fifth group wraps to a new row. Confirm
   with design if more than four groups are planned.

No placeholder, missing-translation or ordering problems were found: Arabic has the
same 6/20/2 structure as English, in the same order.
