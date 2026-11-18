# Clients & Partners — CMS handoff (Slice 4)

Verified read-only against `https://cms.infoline.om/graphql` on 2026-11-11.

## What is connected
`clients` records (existing `CLIENTS` query / `getClients`) now drive the logo rows in
Home `home-1/clients.tsx`, Solutions `solutions/clients.tsx` and Industries `industries/clients.tsx`
(via `lib/clients.ts`). CMS order is kept; media comes from the featured image; alt = media alt,
else record title. Sections are omitted (no static fallback) when the CMS returns no usable logo.

## Slice 5 corrections
- **Arabic logos.** An Arabic client with no logo of its own now uses the English logo of the **same** record,
  reached only through the Polylang relationship (`Client.translations`, language EN, with a featured image). Alt
  text stays the Arabic record's own (media alt, else its Arabic title); no English text is borrowed; names are
  never compared. **Blocker:** `translations` is empty for all 18 EN and both AR clients (verified 2026-11-11),
  so nothing links today and /ar still shows no client section. Content must link each AR client to its EN
  original in Polylang.
- **Home layout.** Up to 10 logos (the Figma count) keep the original static single row (one nowrap row from
  lg, wrapping only below lg as originally built). More than 10 stay on **one** row as the site's existing logo
  ticker at the Figma logo height (88px); logos are neither shrunk nor wrapped onto extra rows. The Slice 4
  multi-row wrap was removed. Reduced motion (fixed in Slice 6): the ticker is replaced by the single logo set wrapped over as many
  rows as needed (centred, unclipped, no hidden duplicate set), so every logo stays visible and accessible. The
  animated single-row ticker is unchanged when motion is allowed. Designer confirmation of the wrapped
  presentation is still welcome.

## Not connected (Backend gap)
- **Home Partners band** (`home/partners.tsx`, two marquee rows): still hardcoded. The `Client`
  type has no Client/Partner field (fields: title, slug, featuredImage, date, language, ...).
  Needs e.g. a `clientType` taxonomy/ACF field (client | partner) so both bands can be filled.
- **Explicit ordering**: no `menuOrder`/order field on `Client`; order is CMS default (newest first,
  all dated 2026-09-18). Needs an order field if Content wants a fixed sequence.
- `home-1/proof.tsx` and `home/partners-logos.tsx` are not mounted on any route; untouched.

## Verified data (2026-11-11)
EN: 18 published. AR: 2 published (`سونكس` id 9673, `سونت` id 9672), **both without logos**.
Every EN logo has empty media alt text (frontend falls back to the record title).

## Content Team pending
- **AR logos**: Arabic records have no featured image and no Polylang link to the English records, so /ar
  shows no client section. Either upload Arabic logos or link AR to EN in Polylang (the frontend then reuses the
  English logo automatically). Logos are never matched by name.
- **Alt text** for all 18 media items.
- **Low-resolution logos** (<= 151px wide, rendered up to ~135-176px): all 18. Smallest: 86x44
  (Ducont, Dubai Technologies, Dion, CX, Avaya, Aspect, Konnect Insights, id 9729).
- **Duplicate / suspect records**: "Asyad" x3 (ids 9713, 9727, 9729) with different
  images; id 9729 "Asyad" uses `Elevatus.png` (name/logo mismatch); id 9725 "Wealth Fund" uses
  `Asyad-4.png`; id 9714 "Public Authority For Electricty Water" uses a file named
  `Telecommunications-Regulatory-Authority-1.png`. Distinct records are kept, only identical
  name+file or same id are collapsed. Content should verify each logo matches its name.
- **Typos**: "Electricty", "Centrl", "konnect-Insights." (trailing dot), inconsistent casing.
- **Classification**: several 86x44 records look like technology partners rather than clients;
  they cannot be separated until the Client/Partner field exists (not inferred by the frontend).
