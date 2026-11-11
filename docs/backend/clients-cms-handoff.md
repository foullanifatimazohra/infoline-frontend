# Clients & Partners — CMS handoff (Slice 4)

Verified read-only against `https://cms.infoline.om/graphql` on 2026-11-11.

## What is connected
`clients` records (existing `CLIENTS` query / `getClients`) now drive the logo rows in
Home `home-1/clients.tsx`, Solutions `solutions/clients.tsx` and Industries `industries/clients.tsx`
(via `lib/clients.ts`). CMS order is kept; media comes from the featured image; alt = media alt,
else record title. Sections are omitted (no static fallback) when the CMS returns no usable logo.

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
- **AR logos**: Arabic records have no featured image, so /ar shows no client section. Logos are
  not copied from EN by design.
- **Alt text** for all 18 media items.
- **Low-resolution logos** (<= 151px wide, rendered up to ~135-176px): all 18. Smallest: 86x44
  (Ducont, Dubai Technologies, Dion, CX, Avaya, Aspect, Konnect Insights, id 9729).
- **Duplicate / suspect records**: "Asyad" x4 (ids 9713, 9727, 9729, 9743-adjacent) with different
  images; id 9729 "Asyad" uses `Elevatus.png` (name/logo mismatch); id 9725 "Wealth Fund" uses
  `Asyad-4.png`; id 9714 "Public Authority For Electricty Water" uses a file named
  `Telecommunications-Regulatory-Authority-1.png`. Distinct records are kept, only identical
  name+file or same id are collapsed. Content should verify each logo matches its name.
- **Typos**: "Electricty", "Centrl", "konnect-Insights." (trailing dot), inconsistent casing.
- **Classification**: several 86x44 records look like technology partners rather than clients;
  they cannot be separated until the Client/Partner field exists (not inferred by the frontend).
