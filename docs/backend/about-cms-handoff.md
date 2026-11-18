# About — CMS handoff (Slice 8)

> **Superseded in part (2026-11-18).** The nine business sections listed below as "Backend-blocked" are now connected to `aboutSettings.aboutPage` / `aboutPageAr`: see [about-page-handoff.md](about-page-handoff.md). This file remains the reference for Company documents.

Verified read-only against `https://cms.infoline.om/graphql` on 2026-11-11. No data was written.

## What is connected
**Company documents** (last About section) reads `aboutSettings.companyProfile` and `aboutSettings.companyProfileAr` (`COMPANY_PROFILE` query, `getCompanyProfile`, `lib/about-documents.ts`). Same client and 300 s data-cache revalidation as every other CMS read: updates appear without a rebuild.

| Design element | CMS source | Notes |
|---|---|---|
| Section heading | `sectionHeading` (AR: `companyProfileAr.sectionHeadingAr`) | locale string when empty; EN text is never shown in Arabic |
| Section intro | `sectionIntro` (AR: `sectionIntroAr`) | same |
| Row 1 / row 2 title | `profileEnLabel` / `profileArLabel` | locale string ("Company Profile — English/Arabic") when empty |
| Row meta ("PDF · 248 KB") | file `mimeType` + `fileSize` | omitted when unknown; no invented size |
| Download link | `profileEnFile` / `profileArFile` `.mediaItemUrl` | http(s) PDF only (mime or `.pdf`); otherwise the row stays a disabled button |

Failure or empty response: both rows render disabled with locale copy, and the error is logged.

## Current CMS state
- `profileEnFile` and `profileArFile` are the **same test file** `Infoline_API_Handover.docx.pdf` (253 KB). **Content Team must replace both with the approved EN/AR company profile PDFs.**
- `sectionHeading`, `sectionIntro`, `profileEnLabel`, `profileArLabel` and the AR heading/intro are empty, so locale copy is shown.

## Sections that stayed static in Slice 8 — now connected (Slice 11)
`aboutSettings` contains only `companyProfile` and `companyProfileAr`. No other About content exists in the schema: no About page record (`pages` holds only legal pages and "Sample Page"), no team/leadership, credentials or statistics content type. `siteGlobal` holds contact/footer/social only.

| Section | Status | Contract needed |
|---|---|---|
| Hero (eyebrow, title, description, video) | Blocked | `aboutHero*` fields (EN + `*Ar`) and a video/poster media field |
| Who we are | Blocked | heading, body paragraphs, highlights, image |
| Accountability | Blocked | heading, intro, repeater of principles |
| Scale | Blocked | repeater of `{value, label}` (figures need Client-approved sources) |
| Credentials | Blocked | repeater of `{title, issuer, description, logo}` |
| Vision | Blocked | heading, statement, repeater of pillars |
| Capability | Blocked | heading, intro, repeater (Services `capabilities` belongs to Solutions, not About) |
| Leadership | Blocked | repeater `{name, role, bio, photo}` per language |
| Closing CTA band | Blocked | label/url pairs (EN + `*Ar`) |
| **Company documents** | **Complete** (test PDFs) | — |

All blocked sections keep the approved design and locale-file copy; they are not marked integrated.

## Content Team outstanding items
- Upload the approved EN and AR company profile PDFs (both slots currently hold one test PDF).
- Optionally fill the heading, intro and per-file labels in both languages (otherwise locale copy is used).
