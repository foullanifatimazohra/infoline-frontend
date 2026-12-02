# Full website Figma parity ledger

Baseline: `feature/home-2-redesign` @ `23a368fd7d6e147050c9b053c0e0d36e00cc2fde` (33 ahead of remote, not pushed).
Figma: `auWXeXpbLl7wo8NCAirbMU`, page `615:1586` "mapped content & images" (inventory refreshed 2026-12-01).
Evidence folder: `docs/qa/full-parity-evidence/` (8.8 MB of screenshots; kept locally, not committed).

Evidence labels: **L** live CMS read-only GraphQL probe (`https://cms.infoline.om/graphql`, 2026-12-01) · **F** Figma node screenshot/metadata · **C** code read · **S** local CMS stub render · **P** live Preview render · **N** not verified.

## Figma inventory (refreshed 2026-12-01)

Unchanged from the previous inventory. No Case Studies AFTER frame and no Why Infoline frame exist.

| Page | BEFORE | AFTER |
|---|---|---|
| Home | 636:17352 | 636:22565 |
| About | 636:17885 | 636:23110 |
| Solutions | 636:18304 | 636:18934 |
| Industries | 636:18593 | 636:23524 (1440x6720, was 6648 BEFORE) |
| Shared header/footer | 636:19231 | 636:19287 |
| Insights | 636:20069 | 636:20346 |
| Careers | 636:20703 | 636:21144 |
| Contact | 636:20925 | 636:21363 |
| Case Studies | 636:23861 | none (NO_APPROVED_DESIGN) |
| Service panels | n/a | 636:21781 |

## Live CMS fill state (L, 2026-12-01)

| Settings group | Fields queried (EN+AR) | Filled |
|---|---|---|
| `homeSettings` (`homePage` / `homePageAr`) | 44 | **0** |
| `aboutSettings` (`aboutPage` / `aboutPageAr`) | 66 | **0** |
| `careersSettings` (`careersPage` / `careersPageAr`) | 38 | **0** |
| `services` list | 42 | 42 |
| `clients` | 180 | 108 (`menuOrder`, `row`, alt text, translations empty) |
| `siteGlobal` | 18 | 18 |
| `careers` vacancies | 28 | 28 |

The components bound to these groups have no static fallback by design (`lib/home-settings.ts`, About, Careers). Every empty field omits its element. The Home, About and Careers pages therefore render their section frames without copy, images, CTAs or stats on any deployment that reads this CMS.

## Ledger

| Page | Section | Figma node | Observed difference | Root cause | Action | Verification | Status |
|---|---|---|---|---|---|---|---|
| Home | Hero background image | 636:22567 ("image 15") | Image missing (owner report) | Case B: `homeSettings.homePage.hero.image` and `homePageAr.heroAr.image` are `null` in the live CMS. Query, mapping (`toImage`), component and `next/image` allow-list were correct; with no CMS image the Hero showed only the ink background. | Owner direction 2026-12-01 (CMS first, static fallback): `getHomeSettingsSafe` now completes every missing field from `HomeV1.fallback` + `/assets/home-1/hero-workshop.webp` (Batch 1 export of Figma 616:6055 / 636:22567, 1920x1071, 73 KB). CMS values still win per field. | S (local render against the live CMS, read-only): EN/AR 1440 + EN 390 captures in evidence folder; image identity matched to the Figma render; unit tests `home-settings-fallback.test.ts` (complete / empty / partial / failure / precedence / no pair mixing). | FIXED_AND_VERIFIED (fallback) · CMS still empty (CMS-H1) |
| Home | Hero headline, description, CTAs | 636:22571, 636:22572, 636:22574/5 | No `h1`, no CTAs (all CMS fields `null`) | Case B | Fallback copy: EN = Figma = client doc; AR = client doc ("إدارة وتطوير عمليات العملاء محليًا في" + accent "سلطنة عُمان"); CTAs to `/contact` (pre-CMS approved targets) | S, U | FIXED_AND_VERIFIED (fallback) · CMS-H2 open |
| Home | Hero stats rail | 636:22576 | Rail omitted | Case B + client doc marks 68 clients / 400+ agents / 6M transactions "approval required before publication" | No fallback on purpose (owner rule: approval-required content stays pending). The Hero bottom is empty until approved. | S | APPROVAL_REQUIRED (CMS-H3) |
| Home | Clients | 636:23080 | 18 logos in 3 rows incl. 7 technology partners and low-res logos; Figma: one row of 10 government clients | Case B: all 18 CMS `clients` records are `clientType = client`; Ducont, Dubai Technologies, Dion, CX Republic, Avaya, Aspect, Konnect Insights are partners; record 9729 is titled "Asyad" but carries the Elevatus logo; no `menuOrder`. The CMS list is non-empty, so it is rendered (no merge, no guessing from names). | Collection fallback added for when the CMS yields no logo (AR has none today): `lib/clients-fallback.ts` → the ten Figma logos in `HomeV1.clients.logos`. EN stays CMS-driven. | S, U (`clients-fallback.test.ts`, `home-clients-layout.test.tsx`) | CMS_CONTENT_REQUIRED (CMS-C1) · AR FIXED_AND_VERIFIED (fallback) |
| Home | Clients heading | 636:23083 | none (fallback copy) | heading fields empty in CMS | fallback `HomeV1.fallback.clients` | S | MATCHED (fallback) |
| Home | Why Trust heading | 636:22593 | 64px vs Figma 36/44 (deferred since Batch 1) | `sectionTitle` constant carried the superseded Final-design 64px | `components/sections/home-1/shared.tsx`: `sectionTitle` = Avenir Heavy 36/44 (Figma style `heading/2xl/semibold`, confirmed via design context) | S: computed 36px/44px | FIXED_AND_VERIFIED |
| Home | Why Trust items + images | 636:22595 | none at content level (static section, PM-04) | — | — | S (reduced-motion capture) | MATCHED |
| Home | What We Do | 636:22622 | heading 64px → 36px; "Nine capabilities" copy; 9 cards in Figma order from CMS | heading size as above; description fallback | as above + fallback | S (1096 vs Figma 1086 tall) | FIXED_AND_VERIFIED |
| Home | Industries | 636:22776 | Cards: CMS order, duplicate test record "Banking Insurance & Fintech 2"; photos and heading wrap fixed in the final targeted pass | Case B (records, `menuOrder`); photos and wrap: see "Final targeted corrections" | CMS-I1 | S | FIXED_AND_VERIFIED (photos, heading) · CMS_CONTENT_REQUIRED (duplicate) |
| Home | What Changes | 636:22822 | heading 64px / 3 lines vs 36/44 / 2 lines | `sectionTitle` | shared fix | S (844 vs 814) | FIXED_AND_VERIFIED |
| Home | Partners | 636:23019 | Logo rows missing (band showed heading only) | Case B: no CMS record classified `partner` with a row | Collection fallback: approved 8 + 9 rows (pre-CMS `46420cf^`), CMS rows win once one partner is placed. Marquee unchanged; reduced motion wraps as before. | S, U | FIXED_AND_VERIFIED (fallback) · CMS-C1 |
| Home | Three Ways | 636:22919 | heading 72px; portraits were older stock (turban / ghutra / hijab) instead of Figma stock 35 / 39 / 20 | outdated assets + `sectionTitleXl` | New crops reproduced from the Figma fills (`get_design_context` 636:22950 / 22978 / 23012, mask 636:22948) at 2x → `/assets/home-1/engage-{clients,vendors,partners}.webp`; lg box = Figma mask 223x486; same fade (Figma mask 11.5–87.75% = existing CSS); AR alt gender adjusted | S (916 = Figma 916 tall), identity verified against stock previews | FIXED_AND_VERIFIED |
| Shared | Closing CTA band | 636:22724 | Missing final periods (EN); AR differed from the client document | locale copy | EN periods per Figma + client doc; AR = client doc "ابدأ بالنتيجة التي تريدها" / "شاركنا التحدي، ونبدأ من واقع التشغيل لا من منتج جاهز"; Figma button label kept | S | FIXED_AND_VERIFIED |
| Shared | Footer geometry | 636:22730, 636:22763, 636:22771 (also Final 406:3929) | Content inset 40px each side at 1440 (columns 160/460/760/1060 vs 120/440/761/1080; tagline 170 vs 130; copyright 80 vs 120) | footer container `max-w-340` (every other section uses `max-w-360`) | `max-w-360` (no change below 1360px) + `xl:ps-10 xl:pe-15` on the legal row | S: measured 130 / 120 / 440 / 760 / 1080 / 120 / legal end 1300 | FIXED_AND_VERIFIED |
| Shared | Footer social icons | 636:22766 | 5 icons (LinkedIn, X, Instagram, Facebook, YouTube) vs 3 in Figma (X, LinkedIn, Facebook) | Case B: `siteGlobal` social links | CMS-S1 | L | CMS_CONTENT_REQUIRED (or Designer confirms 5) |
| Shared | Footer column "Get in Touch" | 636:22757 | Figma "Get in touch" | Case B: FOOTER menu label | exact-string correction in `toFooterColumns` (final targeted pass); CMS-S2 still advised | L, S | FIXED_AND_VERIFIED |

## CMS actions

| ID | Page / section | Locale | Group | Field | Current | Required | Source | Approval |
|---|---|---|---|---|---|---|---|---|
| CMS-H1 | Home / Hero | EN | Home Settings `homePage.hero` | `image` (+ `imageAlt`) | `null` | Upload `handoff-batch1/home/home-hero_616-6055_1920w.webp` (1920 wide, 73 KB; master PNG `home-hero_616-6055_2880x1607.png`). Alt text must come from the client document or be left empty (decorative). | Figma 636:22567; identity checked against the Figma render | Image approved in Figma; alt text not specified |
| CMS-H1-AR | Home / Hero | AR | `homePageAr.heroAr` | `image` (+ `imageAlt`) | `null` | Same asset. The AR group does not inherit the EN image; it must be selected separately. | as above | No AR frame in Figma; same image assumed, confirm |
| CMS-H2 | Home / Hero | EN | `homePage.hero` | `headlineLead`, `headlineAccent`, `description`, `primaryLabel/Url`, `secondaryLabel/Url` | all `null` | Figma: lead "Customer operations built and managed in", accent "Oman."; description "CX operations, quality, training, workforce management, BI and technology — trusted, managed and delivered from Oman."; CTAs "Talk to Our Team" and "Book a CX Workshop" (URLs not in Figma) | Figma 636:22571–22575; client doc `01 Home Bilingual Content_Revised TC.docx` | CTA URLs need PM confirmation |
| CMS-H2-AR | Home / Hero | AR | `homePageAr.heroAr` | same | all `null` | Headline: "إدارة وتطوير عمليات العملاء محليًا في سلطنة عُمان" (the document gives one phrase; the lead/accent split is a Content decision, e.g. accent "في سلطنة عُمان"). Description: "ندير عمليات تجربة العملاء والخدمات والتقنية من عُمان، بثقة محلية ومسؤولية واضحة ونتائج قابلة للقياس". CTAs: "تحدث مع فريقنا" / "احجز ورشة تجربة العملاء" | `01 Home Bilingual Content_Revised TC.docx` (Hero; CTA labels from its CTA block) | Text client-approved; accent split and CTA URLs need Content/PM decision |
| CMS-H3 | Home / Hero stats | EN / AR | `stats` / `statsAr` | 4 rows `value`, `unit`, `label` | `null` | Figma: 22 yrs "Operating in Oman since 2004"; 68 "Clients across six sectors"; 400+ "Omani agents ready to assist you"; 6M+ "Customer transactions a year" | Figma 636:22576 | Figures need Client verification (CT-06) |

### About (Figma 636:23110) — S = local render against the live CMS (all `aboutSettings` fields empty)

| Page | Section | Figma node | Observed difference | Root cause | Action | Verification | Status |
|---|---|---|---|---|---|---|---|
| About | Hero eyebrow + title | 636:23194/23197 | No `h1`, no eyebrow | Case B (CMS empty) | `AboutPage.fallback.hero` (EN Figma / AR pre-CMS approved); hero video fallback `/assets/flying-birds.webm` (pre-CMS) | S, U (`about-page-fallback.test.ts`) | FIXED_AND_VERIFIED (fallback) |
| About | Hero description | 636:23195 | "Part of Omantel Group, based at Knowledge Oasis Muscat" missing | Client doc: Omantel descriptor needs Management / Commercial approval | Left CMS-only | S | APPROVAL_REQUIRED (CMS-A1) |
| About | Who we are copy | 636:23186/23187 | Empty | Case B | Fallback = client doc (EN + AR paragraph); AR heading = pre-CMS approved heading. Accent colour on "Infoline," not reproducible (heading is one CMS string) | S | FIXED_AND_VERIFIED (fallback) · accent: BACKEND_REQUIRED (existing handoff gap) |
| About | Who we are image | 636:23188 (Union) | Old office photo, mirrored, centre window lower (superseded Final-design geometry) | Component geometry from the old frame; no CMS image | Windows + photo box re-derived from the AFTER Union (519x395, centre top, sides +43, no mirror, photo box registered against the Figma render); fallback image = Batch 1 `about-hero-side-portrait_618-13775_1920w.webp` → `/assets/about/who-we-are-portrait.webp` | S: panel capture vs Figma Union render (same framing) | FIXED_AND_VERIFIED |
| About | Accountability | 636:23112–23127 | Empty | Case B | Fallback = client doc heading + 4 points (EN/AR); intro EN Figma / AR pre-CMS | S | FIXED_AND_VERIFIED (fallback) |
| About | Scale | 636:23203 | Empty dark band with only an eyebrow | Case B; Figma still "Lorem Ipsum"; figures (1,400+, 68, 6M, 400+) need approval | No fallback; section now omitted when it has no content (no empty band) | S | APPROVAL_REQUIRED (CMS-A2) |
| About | Credentials | 636:23201/23202 | Empty | Case B | Fallback copy + badge1/badge2.svg (pre-CMS). Figma accent colours on "ISO 9001:2015" / "COPC-certified" not reproducible (one CMS string) | S | FIXED_AND_VERIFIED (fallback) · accent: BACKEND_REQUIRED |
| About | Vision copy | 636:23305/23319 | Empty | Case B | Fallback (EN Figma, AR pre-CMS) | S | FIXED_AND_VERIFIED (fallback) |
| About | Vision image | 636:23311 (stock06) | Old static group photo, rounded 564x376 | Static asset in `vision.tsx` predates AFTER | Crop reproduced at 2x from the Figma fill → `/assets/about/vision-mission.webp`, placed at the AFTER rect (93.36, 20.79, 436x355, no rounding); third cross removed (AFTER has two) | S: identity = stock 06 / Batch 1 `about-vision-cutout` | FIXED_AND_VERIFIED |
| About | Capability | 636:23288–23299 | Empty | Case B | Fallback (80%+ / 100% / 45 are not approval-gated in the client doc) | S | FIXED_AND_VERIFIED (fallback) |
| About | Leadership | 636:23302–23429 | Section rendered empty | Case B + client doc: names, titles, portraits need HR / Company Secretariat approval; the client doc lists different people than the pre-CMS copy | No fallback; section omitted when empty | S | APPROVAL_REQUIRED (CMS-A3) + BACKEND_REQUIRED (group field, existing handoff) |
| About | Company documents | 636:23431/23443 | Renders CMS documents | — | — | S | MATCHED (CMS) · test PDF in both slots (existing CT item) |
| About | Closing CTA | 636:23456 | Empty | Case B | Fallback = client doc EN/AR (Talk to Our Team → /contact, Explore Our Capabilities → /solutions) | S | FIXED_AND_VERIFIED (fallback) |

### Solutions (Figma 636:18934, panels 636:21781) — S = local render against the live CMS

| Page | Section | Figma node | Observed difference | Root cause | Action | Verification | Status |
|---|---|---|---|---|---|---|---|
| Solutions | Hero copy + CTAs | 636:18936 | No `h1`, description or buttons | Case B: hub `hero` empty EN/AR | Fallback = client doc 03 (EN/AR); buttons → /contact; metadata uses the same fallback | S, U (`solutions.test.ts`) | FIXED_AND_VERIFIED (fallback) |
| Solutions | Service order (hero index + rail) | 636:18983 | Reversed (HR Outsourcing first) | Case B: no record has `menuOrder`; WordPress serves newest first | `inApprovedOrderWhenUnset` (lib/solutions.ts): approved order by base slug while no `menuOrder` is set; CMS order wins once set. Also orders Home "What we do" (doc order: WFM 6, Tech 7, HR 8; Home Figma shows Tech 6, HR 7, WFM 8 → designer confirmation) | S, U (`solutions-fallback.test.ts`) | FIXED_AND_VERIFIED · DS confirm Home order |
| Solutions | Catalogue heading / intro | 636:18975 | heading and intro corrected to the Figma wording (exact-string rules) | Case B: CMS hub `heading` / `intro` | exact-string corrections, final targeted passes 1 and 2 | L, S | FIXED_AND_VERIFIED (heading and intro) |
| Solutions | Panels: headline, summary, CTA | 636:21781 | Only title + chips rendered | Case B: `serviceHeadline`, `serviceSummary` empty; CTAs "Explore pillar" → old pillar URLs | Per-field fallback by base slug from doc 03 (EN/AR). Left empty (approval): Technology Services summary (AI/hosting, IT/Security), HR Outsourcing headline + summary (HR/Legal) | S, U | FIXED_AND_VERIFIED (fallback) · APPROVAL_REQUIRED (2 services) |
| Solutions | Panel photos | 636:21781 | Same placeholder office photo on all 8 records | Case B: every record's featured image is `Rectangle-108.png` (CMS value wins) | Upload `handoff-batch2/service-images/` 01–09 (CMS-SO2) | L | CMS_CONTENT_REQUIRED |
| Solutions | Panel chips | 636:21781 | Channel + SLA chips shown | Case B: `services[]` still filled; batch 2 handoff: leave empty (placeholders, SLA wording needs Operations approval) | CMS-SO3 | L | CMS_CONTENT_REQUIRED |
| Solutions | Managed Branch & Retail (9th) | 636:21781 row 9 | Static entry (EN), no CMS record | existing BE/CT item; doc 03: ninth service needs Operations / BD approval | unchanged | S | APPROVAL_REQUIRED |
| Solutions | Arabic catalogue | — | 3 outdated "pillar" records (People & Finance, Technology & Enterprise, CX & BPO) | Case B: AR records were never re-created for the nine services | CMS-SO4 (AR records; fallback copy then applies per field) | L | CMS_CONTENT_REQUIRED |
| Solutions | Partner CTA band | 636:19092 | Missing | Case B: hub `partnerCta` empty | Fallback = doc 03 (EN/AR) → /contact (partner route awaits BD) | S | FIXED_AND_VERIFIED (fallback) |
| Solutions | FAQ | 636:19104 | Missing | Case B: hub `faq` empty | Fallback = pre-CMS FAQ (same questions as Figma; "eight" → "nine" per Figma AFTER answer); the data-residency question is left out (IT / Security approval) | S, U | FIXED_AND_VERIFIED (fallback, 3 of 4) · APPROVAL_REQUIRED (Q4) |
| Solutions | Clients | 636:19140 | 18 mixed logos | Case B (same as Home CMS-C1) | CMS-C1 | S | CMS_CONTENT_REQUIRED |
| Home | What we do card promises | 636:22628 | Cards had no description | Case B: `serviceSummary` empty | Fallback = client doc 01 "One-line promise" (EN/AR) by base slug (lib/home.ts) | S | FIXED_AND_VERIFIED (fallback) |

### Industries (Figma 636:23524) — S = local render against the live CMS

| Page | Section | Figma node | Observed difference | Root cause | Action | Verification | Status |
|---|---|---|---|---|---|---|---|
| Industries | Hero headline + intro | 636:23524 hero | No `h1`, no intro | Case B: hub `hubHeadingLead/Accent`, `hubIntro` empty | Fallback = client doc 04 (EN/AR), headline pair resolves together; metadata uses it too | S, U (`industries.test.ts`) | FIXED_AND_VERIFIED (fallback) |
| Industries | Hero sector index | hero rail | CMS order with duplicate test record | Case B | Approved order (below) | S | FIXED_AND_VERIFIED (order) · duplicate CMS-I1 |
| Industries | "How does CX differ" | differ block | Missing | Case B: hub `differ` empty | Fallback = doc 04 heading + text (EN/AR) | S | FIXED_AND_VERIFIED (fallback) |
| Industries | Sectors heading | "Six sector groups" | Shows "BBB" | Case B: hub `heading` is a test value (CMS wins) | CMS-I2 | L, S | CMS_CONTENT_REQUIRED |
| Industries | Sectors intro | sectors header | Missing | No CMS field exists (contract gap) | Static client-doc copy via new optional `description` slot in `sectors.tsx` (EN/AR) | S | FIXED_AND_VERIFIED |
| Industries | Sector order | cards 01–06 | Duplicate first, then CMS newest-first | Case B: no `menuOrder` | `inSectorOrderWhenUnset`: doc order 01–06 while unset; a `-2` copy sorts right after its original; CMS order wins once set | U (caught a regex escaping bug, fixed) | FIXED_AND_VERIFIED |
| Industries | Card headline + button | cards | Missing | Case B: `industryHeadline` empty; CTA URLs rejected (CMS host) | Per-field fallback by base slug (doc 04 EN/AR) → /contact | S (viewport capture card 01), U | FIXED_AND_VERIFIED (fallback) |
| Industries | Card label | cards | "What we run here" | locale string | "More detail" / "تفاصيل أكثر" (doc 04, Figma) | S | FIXED_AND_VERIFIED |
| Industries | Card photos + tags | cards | CMS photos differ from Figma stock; utilities tags are client results | Case B; doc 04: sector performance figures need Operations approval | CMS-I3 (photos), CMS-I4 (tags approval) | L | CMS_CONTENT_REQUIRED + APPROVAL_REQUIRED |
| Industries | Duplicate record | — | "Banking Insurance & Fintech 2" shows as a 7th card | Case B: test record published | CMS-I1 (unpublish) | L | CMS_CONTENT_REQUIRED |
| Industries | Closing CTA band | section#cta | Missing | Case B: hub `cta*` empty | Fallback = doc 04 "Your sector. Your operating reality" (EN/AR) → /contact | S | FIXED_AND_VERIFIED (fallback) |
| Industries | FAQ | FAQ | Missing | Case B: hub `faq` empty | Fallback = doc 04 three Q&As (EN/AR) | S | FIXED_AND_VERIFIED (fallback) |
| Industries | Clients | clients | 18 mixed logos | CMS-C1 | — | S | CMS_CONTENT_REQUIRED |

### Careers (Figma 636:21144) — S = local render against the live CMS (all `careersSettings` fields empty)

| Page | Section | Figma node | Observed difference | Root cause | Action | Verification | Status |
|---|---|---|---|---|---|---|---|
| Careers | Hero copy | 636:21201/21202 | No `h1`, no description | Case B | Fallback = Figma / doc 07 (EN), doc 07 description + pre-CMS title (AR); hero photo unchanged | S | FIXED_AND_VERIFIED (fallback) |
| Careers | Capability | 636:21259–21270 | Empty band with only its eyebrow | Case B; doc 07: "Omanisation and development figures" need HR / MarCom approval (the intro quotes them) | No fallback; band omitted when empty. Same figures removed from the About capability fallback for consistency | S, U | APPROVAL_REQUIRED (CMS-CA1) |
| Careers | Learn / Why join | 636:21217–21253 | Empty | Case B | Fallback heading + intro (Figma / pre-CMS) + doc 07 bullets (EN/AR) + pre-CMS icons `learn/1-4.svg`; "Ready for your next role?" block unchanged (locale); Talent Network stays disabled (PM-02); the "[ADD — HR approval needed]" programme paragraph is not used | S | FIXED_AND_VERIFIED (fallback) |
| Careers | Traits | 636:21276–21297 | Empty | Case B | Fallback heading + six traits (Figma / pre-CMS, EN/AR); icons are the existing decorative glyphs | S | FIXED_AND_VERIFIED (fallback) |
| Careers | Vacancies | 636:21148–21182 | Same four roles, different order | Case B: CMS order | CMS-CA2 (`menuOrder`); Apply stays disabled (existing safety behaviour) | S | CMS_CONTENT_REQUIRED (order) |
| Careers | Closing CTA "Don't see your fit?" | 636:21191–21194 | Empty | Case B | Fallback (Figma / pre-CMS EN/AR) → /contact | S | FIXED_AND_VERIFIED (fallback) |

### Insights, Contact, Case Studies (S = local render against the live CMS)

| Page | Section | Figma node | Observed difference | Root cause | Action | Verification | Status |
|---|---|---|---|---|---|---|---|
| Insights | Hero, callout, themes, case-study rail | 636:20346 | none material | static locale copy (PM-04) | — | S | MATCHED |
| Insights | Featured proof photo | 636:20554 (stock 53) | Old static photo in a 561px box | static asset predates AFTER | Crop reproduced at 2x from the Figma fill → `/assets/insights/featured-proof.webp`; xl box 439x471 flush end (Figma rect clipped by the 1277x473 panel) | S (EN/AR 1440, EN 390) | FIXED_AND_VERIFIED |
| Insights | Format cards | formats | One placeholder thumbnail on every card | Case B: insight featured images | CMS-IN1 | S | CMS_CONTENT_REQUIRED |
| Insights | AR closing CTA | section#cta | AR labels were English ("View Case Studies", "Discuss Your Operation"; PQA-010) | locale | Client doc 06 Arabic: heading, description, "استعرض دراسات الحالة" / "ناقش عملياتك" | S (AR text scan) | FIXED_AND_VERIFIED |
| Insights | AR case-studies rail intro | rail | "Real results from real partnerships…" is English on /ar | no Arabic in any client document | CT-AR1 (translation) | S | APPROVAL_REQUIRED |
| Contact | Hero title | 636:21368 | Missing final period | locale | "partner in Oman." | S | FIXED_AND_VERIFIED |
| Contact | Callout photo | 636:21523 | Old agent / hologram image | static asset predates AFTER | Transparent cut-out exported as the Figma 498x498 cover square at (-91, -75) → `/assets/contact/contact-team.webp` | S (EN/AR 1440, EN 390) | FIXED_AND_VERIFIED |
| Contact | Route cards, form, rail, map | 636:21371–21414 | match; submissions stay disabled by the Preview guard | — | — | S | MATCHED |
| Contact | "Or download the company profile →" | 636:21413 | Not shown | removed earlier on purpose: no real PDF (About documents hold a test PDF) | Restore with the approved PDF (CMS-AB1) | C | CMS_CONTENT_REQUIRED |
| Contact | Phone, fax, social | 636:21522, rail | CMS +968 2416 2626 vs Figma +968 2446 2626 + fax; 5 social icons vs 3 | Case B: `siteGlobal` (MarCom confirmation pending) | CMS-S1, CMS-S3 | L | APPROVAL_REQUIRED |
| Case Studies | All | 636:23861 (BEFORE only) | Hero `h1` "AAA"; a "… 2" test chapter | Case B: hub test value, test record | No AFTER design: implementation preserved; CMS values present so no fallback | S | NO_APPROVED_DESIGN · CMS-CS1 |
| Why Infoline | — | none | no route, no Figma frame (doc 05 exists) | — | — | C | NO_APPROVED_DESIGN |

## Consolidated CMS actions (Content Team; nothing was written to WordPress)

Every "fallback" row above is replaced automatically once the CMS field (or list) is filled.

| ID | Page / section | Locale | Group / record → field | Live value (2026-12-01) | Required value / asset | Source | Approval |
|---|---|---|---|---|---|---|---|
| CMS-H1 | Home hero image | EN, AR | Home Settings `homePage.hero.image`, `homePageAr.heroAr.image` | null | `handoff-batch1/home/home-hero_616-6055_1920w.webp` (both) | Figma 636:22567 | approved design |
| CMS-H2 | Home hero copy, CTAs | EN, AR | `hero.headlineLead/Accent`, `description`, `primary/secondaryLabel+Url` | null | values in `HomeV1.fallback.hero` | doc 01, Figma | CTA URLs: PM |
| CMS-H3 | Home stats | EN, AR | `stats` / `statsAr` | null | 22 yrs / 68 / 400+ / 6M+ + labels | Figma 636:22576 | Management + Operations |
| CMS-C1 | Clients / Partners | EN | `clients` 9729–9743 `clientType`, `row`, `menuOrder` | all `client` | Ducont, Dubai Technologies, Dion, CX Republic, Avaya, Aspect, Konnect Insights, Elevatus → `partner` + row; 9729 title "Asyad" → "Elevatus"; order the 10 Figma clients; replace low-res logos | Figma 636:23080 / 23019 | — |
| CMS-C2 | Clients | AR | `clients` translations | none | Polylang AR links | — | — |
| CMS-A1 | About hero description | EN, AR | `aboutPage.hero.description` | null | "Part of Omantel Group, based at Knowledge Oasis Muscat" | Figma 636:23195 | Management / Commercial |
| CMS-A2 | About scale | EN, AR | `aboutPage.scale.*` | null | heading + description (Figma still Lorem Ipsum) + six figures | Figma 636:23203 | Designer copy + Management |
| CMS-A3 | About leadership | EN, AR | `aboutPage.leadership.members[]` | empty | doc 02 names, titles, portraits; Backend group field | doc 02 | HR / Company Secretariat |
| CMS-CA1 | Careers + About capability figures | EN, AR | `careersPage.capability.*`, `aboutPage.capability.items` | null | 80%+ / 100% / 45 + intro | Figma 636:21259, 636:23292 | HR / MarCom |
| CMS-CA2 | Careers vacancies | EN | `careers` `menuOrder` | unset | CX Agent, Team Leader, WFM Analyst, QA Specialist | Figma 636:21148 | — |
| CMS-SO1 | Solutions catalogue heading / intro | EN, AR | Solutions hub `heading`, `intro` | "Eight services…" | "Nine services, one operating model" + nine-service intro | Figma 636:18975 | — |
| CMS-SO2 | Solutions photos | EN, AR | 8 `solutions` `featuredImage` | all `Rectangle-108.png` | `handoff-batch2/service-images/01…09` | Batch 2 handoff §4 | — |
| CMS-SO3 | Solutions chips | EN | `solutionContent.services[]` | channel + SLA chips | empty | Batch 2 handoff §3 | SLA wording: Operations |
| CMS-SO4 | Solutions AR records | AR | `solutions` AR | 3 old pillar records | nine AR records linked to the EN slugs | doc 03 | 9th service: Operations / BD |
| CMS-SO5 | Solutions copy | EN, AR | `serviceHeadline`, `serviceSummary`, CTA, `menuOrder` | null / "Explore pillar" | Batch 2 handoff §3 table | doc 03 | Tech summary: IT/Security; HR Outsourcing: HR/Legal |
| CMS-I1 | Industries duplicate | EN | `industries` "Banking Insurance & Fintech 2" | published | unpublish | — | — |
| CMS-I2 | Industries sectors heading | EN, AR | Industries hub `heading` | "BBB" | "Six sector groups" / "ست مجموعات قطاعية" | doc 04 | — |
| CMS-I3 | Sector photos (Industries, Home) | EN, AR | `industries` `featuredImage` | old photos | Figma AFTER sector photos | Figma 636:23524 | — |
| CMS-I4 | Industries tags | EN, AR | `procurementTitles` (utilities results) | SLA 68%→94% etc. | keep only with evidence | doc 04 | Operations |
| CMS-IN1 | Insights cards | EN | insight `featuredImage` | one placeholder | per-article images | — | — |
| CMS-S1 | Footer / Contact social | EN, AR | `siteGlobal` social links | 5 networks | X, LinkedIn, Facebook (Figma) | Figma 636:22766 | MarCom / Designer |
| CMS-S2 | Footer menu | EN | FOOTER menu label | "Get in Touch" | "Get in touch" | Figma 636:22757 | — |
| CMS-S3 | Contact details | EN, AR | `siteGlobal` phone / fax | +968 2416 2626, no fax | Figma +968 2446 2626 + fax | Figma 636:21522 | MarCom |
| CMS-AB1 | Company profile | EN, AR | `aboutSettings.companyProfile(Ar)` | one test PDF | approved EN / AR PDFs (then restore the Contact link) | — | — |
| CMS-CS1 | Case Studies | EN | hub `hubHeading`; "… 2" chapter | "AAA"; published | real heading; unpublish the test record | — | — |

## Designer / approval items (left unchanged)

- Home "What we do" order: documents and service panels (WFM 6, Tech 7, HR 8) vs Home AFTER (Tech 6, HR 7, WFM 8). The site follows the documents; Designer to confirm.
- Fallback Arabic to review: hero accent split ("سلطنة عُمان"), "تسع قدرات" / "الخدمات التسع" (eight → nine), AR Partners description (no approved text, omitted; listed in `tests/unit/i18n/messages.test.ts`), AR Who-we-are heading (pre-CMS wording).
- Below 1440 there are no Figma frames: heading sizes on mobile follow the existing 28/36 step.

## Summary

| Page | Sections | Matched or fixed | CMS-blocked | Approval / no design |
|---|---|---|---|---|
| Shared (CTA band, footer) | 4 | 2 | 2 | 0 |
| Home | 12 | 9 | 2 | 1 |
| About | 13 | 9 | 0 | 4 |
| Solutions | 12 | 6 | 4 | 2 |
| Industries | 13 | 9 | 3 | 1 |
| Careers | 6 | 4 | 1 | 1 |
| Insights | 5 | 3 | 1 | 1 |
| Contact | 5 | 3 | 1 | 1 |
| Case Studies, Why Infoline | 2 | — | 1 | 2 NO_APPROVED_DESIGN |

Evidence: frontend parity verified on local renders (S) of the current code against the live CMS (read-only), EN/AR at 1440 and EN at 390. Live Preview pixels were not captured (no share link was created). Animation code was not changed: ANIMATION_BEHAVIOR_PRESERVED (the only removed transform is the Who-we-are photo mirror, which the AFTER design drops).

---

## Reconciliation with PM direction (2026-12-01): Figma is the only source

Supersedes every "client doc", "doc 0x", Batch 2 stock and Dropbox reference above. Google Drive documents, Dropbox stock and their local copies are no longer used as a source for content or images.

### Content provenance (checked string by string against the Figma layer text and the accepted pre-CMS locale history: `5cbd515`, `6ff680f^`, `468c4c2^`, `2e09116^`, `33ad1c5^`, `46420cf^`, `23a368f`)

| Result | Items |
|---|---|
| English kept: identical to Figma text | All Home, About, Solutions, Industries, Careers, Contact and CTA fallback English (Solutions button labels verified on the Figma button instances 636:21867…22476; the About accountability intro joins the two Figma paragraphs 636:23114 / 23115) |
| English added from Figma (previously withheld only because a client document flagged it) | About hero description "Part of Omantel Group, based at Knowledge Oasis Muscat" (636:23195); Technology Services summary (636:22369); HR Outsourcing headline and summary (636:22455 / 22456); Solutions FAQ question "Can data stay inside Oman?" (Figma 636:19104) with the accepted pre-CMS answer |
| Arabic replaced: document Arabic → accepted pre-CMS Arabic | Home hero (lead, accent, description, both CTAs), Home "What we do" description (accepted text still says ثماني, eight), Home CTA band, Insights CTA band (accepted English button labels restored = PQA-010), About who-we-are paragraph, accountability heading + four points, closing CTA heading + primary label, Solutions hero / partner band / FAQ, Industries hero / differ / six sector headlines + buttons / FAQ / card label "ما نشغّله هنا", Careers hero description and four benefit chips |
| Arabic removed (no accepted Arabic exists; Figma has no Arabic) | 24 Solutions service headline / summary / button strings, 8 Home capability promises, Industries hero intro, sectors heading and intro, Industries closing CTA band (hidden in Arabic), About closing CTA description + secondary button, Solutions partner secondary button, Home Partners description. Listed explicitly in `tests/unit/i18n/messages.test.ts` (`AR_TRANSLATION_GAPS`) |
| Localization gaps to fill (Arabic translation needed) | all rows of the previous line, plus: Home "What we do" says eight (ثماني) and Insights CTA buttons are English (accepted text) |

### Images (every significant image; direct Figma export unless noted)

| Page | Section | Figma node | Final asset | Source | Verification |
|---|---|---|---|---|---|
| Home | Hero | 636:22567 | `/assets/home-1/hero-workshop.webp` (1920w) | Figma fill (re-exported; identical to the former Batch 1 file) | S EN/AR 1440 + 390 |
| Home | Why Trust circles | 636:22603 / 22609 / 22615 / 22621 | `/assets/home-1/why-trust-1…4.webp` (unchanged) | pre-existing, identity matched to the Figma render | visual side-by-side |
| Home | Three Ways | 636:22950 / 22978 / 23012 (+ mask 636:22948) | `/assets/home-1/engage-*.webp` | Figma fills, cropped to the Figma rect/mask | S |
| Home / Industries | Sector photos | 636:23757, 23608, 23552, 23634, 23580, 23662 | `/assets/industries/sectors/<slug>.webp` | Figma fills | the Figma photo replaces the exact known non-Figma CMS file of each record and fills any sector with no CMS photo (final targeted pass); any other CMS photo wins |
| About | Who we are | 636:23188 (Union) | `/assets/about/who-we-are.webp` (1038x790) | Figma render of the Union (the Batch 1 source node 618:13775 no longer exists); only the gap columns between windows were edge-filled so the hover zoom never shows a seam | S EN/AR, e2e geometry |
| About | Vision | 636:23311 | `/assets/about/vision-mission.webp` | Figma fill, cropped to the rect | S |
| Solutions | 8 service panels | 636:21868 … 22477 | `/assets/solutions/panels/<slug>.webp` (580w, exact 290x419 aspect) | Figma fills (portrait 1439x2080; the Batch 2 stock files were a different crop and are not used) | S (CX Operations panel) |
| Solutions | Managed Branch panel | 636:22564 | not shipped | — | the 9th entry links to its own page (no panel) |
| Insights | Featured proof | 636:20554 | `/assets/insights/featured-proof.webp` | Figma fill | S |
| Insights | Callout | 636:20349 | unchanged | pre-existing, matched visually | S |
| Contact | Callout | 636:21523 | `/assets/contact/contact-team.webp` | Figma fill | S |
| Careers | Hero, learn background | 636:21196 / 21197 | unchanged | pre-existing, matched visually | S |

### CMS values that are present but wrong

| Value | Handling | Rule (narrow, structural) |
|---|---|---|
| Same placeholder photo on all 8 services | Replaced by each service's Figma panel photo | exact verified file only: `/wp-content/uploads/2026/09/Rectangle-108.png` (`isKnownPlaceholderMedia`); every other CMS photo wins, even one reused on several records |
| Sector photos (`Rectangle-109 … -109-4.png`, Logistics and Real Estate share `-109-4`) | Replaced by the Figma sector photo, but only the exact (record, file) pairs verified as non-Figma; reuse of a file replaces nothing; any later CMS photo wins | exact pairs in `lib/cms-placeholders.ts` |
| Industries heading "BBB", Case Studies headline "AAA" | Treated as empty → "Six sector groups" (Figma) / accepted pre-CMS headline | `isPlaceholderText`: one letter repeated 3+ times; applied to those two hub fields only |
| "Banking Insurance & Fintech 2", "… history 2" | **Not filtered** (still rendered): a numbered copy with identical content cannot be told apart safely from a legitimate numbered series (the CMS stub's many-records scenario has exactly that shape) | CMS correction CMS-I1 / CMS-CS1 (unpublish) |
| Service order (no `menuOrder`) | Figma order per page: Solutions WFM 6 / Tech 7 / HR 8; Home Tech 6 / HR 7 / WFM 8 | only while no record has a `menuOrder` |
| "Eight services, one operating model" (hub heading) | Replaced by Figma "Nine services, one operating model" (exact string only); the intro sentence is not touched | CMS-SO1 (intro) |
| Arabic services: 3 old pillar records | **Not reconciled**: different slugs, no accepted Arabic copy for the nine services | CMS correction CMS-SO4 (nine AR records linked to the EN slugs) |
| Solutions channel / SLA chips | Kept: they are the Figma panel chips | CMS-SO3 withdrawn |

### Who-we-are mirror

The removed `transform: scaleX(-1)` (baseline `23a368f`) was a static flip of the photo, not motion: it had no transition, trigger or timing. The AFTER design shows the photo unmirrored, and the shipped asset is the Figma render itself, so mirroring it would invert the approved design. The section's motion is unchanged: the `Parallax` wrapper (speed 0.08), the per-window hover zoom (`group-hover:scale-105`, 500 ms) and its reduced-motion override are the baseline code. ANIMATION_BEHAVIOR_PRESERVED.

### Hidden sections (still hidden; each needs approval of statistics or personal information)

| Section | Figma content | Why hidden | Needed |
|---|---|---|---|
| Home hero stats | 22 yrs / 68 / 400+ / 6M+ | statistics awaiting client verification (CT-06) | Management / Operations approval |
| About Scale | "Lorem Ipsum" heading + six figures | placeholder copy + statistics (CT-05) | Designer copy + approval |
| About Leadership | 10 names, roles, portraits | personal information; Figma names differ from the previously published ones | HR / Company Secretariat |
| Careers Capability (+ About capability figures) | 80%+ / 100% / 45 | statistics (Omanisation) | HR / MarCom |

### Shared

- Phone: CMS `siteGlobal` +968 2416 2626 vs Figma +968 2446 2626 (+ a fax line in Figma). Not changed; MarCom to confirm the operational number.
- Social icons: CMS has 5 valid destinations (LinkedIn, X, Instagram, Facebook, YouTube); Figma shows 3 (X, LinkedIn, Facebook). Not changed (no URLs invented, none removed); Designer / MarCom decision.
- Footer menu label "Get in Touch" (CMS): displayed as Figma "Get in touch" by an exact-string rule; fixing the CMS label (CMS-S2) is still advised.

---

## Final targeted corrections (after the Preview verification of `201b377`)

Frontend only, uncommitted. No WordPress, environment, protection, deployment or share-link change.

| Item | Figma node | Before | Change | Precedence / safety | Verification | Status |
|---|---|---|---|---|---|---|
| Industries sector-intro fade-in | — (no designer request) | The new paragraph was a `StaggerItem` (an entrance animation nobody asked for) | Plain static `<p>`; nothing else in `sectors.tsx` motion code differs from baseline `23a368f` (`git diff` shows only the new prop and the static paragraph) | — | Runtime: no inline style, opacity 1 at t+0 / +400 / +1500 ms. Pinned stack, same stub data, baseline `23a368f` vs this code, 234 card-samples each: **0** differences in card positions, **0** in transforms, **0** in static properties (sticky offset, z-index, `animation-timeline`, range, timing, fill, origin); reduced motion identical. Baseline repeats itself exactly | FIXED_AND_VERIFIED · ANIMATION_BEHAVIOR_PRESERVED |
| Sector photos (Home rail + Industries cards) | 636:23552–23757 | CMS photos are different stock photos (checked visually, all five distinct files) | Exact record+file pairs replaced by the Figma photo (`lib/cms-placeholders.ts`): telecom ← `Rectangle-109.png`, government ← `-109-1`, banking-insurance-fintech ← `-109-2`, utilities ← `-109-3`, logistics ← `-109-4`, real-estate ← `-109-4` (`/wp-content/uploads/2026/09/`) | Replaced only while the record still carries that exact file; any other file, another record's file, a different upload path, or a stub URL is kept; file reuse alone replaces nothing. Alt text = record title (CMS convention) | 7 unit tests incl. later-CMS-photo precedence and reuse; rendered: all Home rail and Industries cards serve `sectors/*.webp`, EN 1440 + 390 | FIXED_AND_VERIFIED |
| Solutions catalogue heading | 636:18980 | CMS: "Eight services, one operating model" | Only that exact string → Figma "Nine services, one operating model" (`lib/solutions.ts`) | Any other CMS heading (even a one-character edit) is kept; Arabic untouched | unit (exact match, 6 non-matches); rendered EN 1440 + 390 | FIXED_AND_VERIFIED (heading; the intro is handled in the next section) |
| Home Industries heading | 636:22780 | One line at 1440 | `lg:max-w-[500px]` on the `h2` (measured: "…start" 459 px, "…start here" 545 px); animation wrappers untouched | lg and up only; CMS text unchanged | rendered: EN 2 lines at 1440 (matches Figma break "start / here instead."), EN 390 natural 2 lines, AR 1440 and 390 2 lines | FIXED_AND_VERIFIED |
| Footer column label | 636:22757 | CMS: "Get in Touch" | Only that exact top-level title → "Get in touch" (`lib/menu-model.ts`) | Destination, children and every other label stay the CMS's; Arabic untouched | unit (exact match; "Get in Touch Today" and "Get in touch" unchanged; target and links kept); rendered EN | FIXED_AND_VERIFIED |

Superseded by the table above: the Home Industries heading wrap (row "Home / Industries"), the footer label (row "Footer column Get in Touch", CMS-S2), the Solutions heading (CMS-SO1, heading only), and the earlier statements that sector CMS photos are kept as they are (CMS-I3 now only matters for future photos).

Still CMS: duplicate test records; Arabic sector and service records (the Arabic Home rail shows a CMS image reading "DEMO"; unchanged and out of scope); everything in the earlier CMS and approval tables.

### Final targeted corrections, pass 2 (Solutions intro, Arabic DEMO photo)

| Item | Figma node | Before | Change | Precedence / safety | Verification | Status |
|---|---|---|---|---|---|---|
| Solutions catalogue intro | 636:18982 | CMS: "Infoline's service catalogue is built around **eight** modular services. Each can be delivered independently or combined into one operating model, with agreed measures, governance and accountability." | Only that exact string → the identical Figma text with "nine" (`correctedCatalogueIntro`, `lib/solutions.ts`); Figma and CMS differ only in that one word | Any other intro (a one-character edit, a curly apostrophe, a trailing space) is kept; Arabic untouched | 7 unit cases (1 match, 6 non-matches) | FIXED_AND_VERIFIED |
| Arabic Home rail / Industries photo | 636:23757 (Telecom & Technology) | AR record `telecom-2` ("الاتصالات", id 9656, Polylang translation of `telecom-technology`) carries `/wp-content/uploads/2026/09/images.png`, a 500x613 stock vector reading "DEMO" | Exact pair (`telecom-2`, that file) → the Figma Telecom & Technology photo, alt = the record title (`lib/cms-placeholders.ts`, `lib/industries.ts`); applies to the Home rail and the Industries page | Any other file or a later CMS photo on `telecom-2`, or `images.png` on any other record, is kept; no record is created or translated | 3 industries unit tests + 1 Home test (AR) | FIXED_AND_VERIFIED (that record) |
| Arabic `healthcare-2` ("الرعاية الصحية", id 9657) | none | Carries the same DEMO `images.png` | **Not mapped**: Figma has no Healthcare sector and its Polylang link (banking-insurance-fintech) contradicts its title | — | explicit test that it is left alone | CMS_CONTENT_REQUIRED: upload a real photo, or unpublish the record, or link it to the right English record |
| Arabic `government-public-authorities-2` (id 9655) | 636:23580 | Carries a lightbulb icon (`download-removebg-preview.png`, 183x148) | Not part of the reported DEMO image, so unchanged | — | explicit test that it is left alone | CMS_CONTENT_REQUIRED (the Figma Government photo is the counterpart; a one-line extension of the same rule if requested) |

---

## PM feedback: Home clients logo quality and Careers Apply button

Frontend only, uncommitted. No WordPress mutation, no `.env.local` change, no deployment. English is the priority; Arabic was only regression-checked.

### Home clients carousel: low-quality logos

**Root cause.** The CMS media is genuinely low resolution, not a wrong GraphQL variant or a Next.js/CSS defect: `mediaItemUrl` and `sourceUrl` are the same file, and the uploaded logos are 86x44 (the 8 partner-classified records) and 111x57 to 151x77 (the 10 real clients). The Figma row (636:23080) holds the same ten logos as 400x205 raster originals (raw fills, not vector; `svgAssets` is empty). Because a populated CMS image always won, the Figma-quality static list was never shown (CMS-first with fallback only when the CMS is empty). `next/image` does not degrade them (the CMS ones are simply too small, shown at 2x = blurry).

**Change** (`lib/clients.ts`, `preferFigmaOriginal`). Exactly ten known low-resolution CMS upload paths (`/wp-content/uploads/2026/09/...`) are replaced by their Figma original already in `/assets/clients/`. The ten assets are byte-identical (SHA-1) to the current Figma raw exports, so no new files were added. Name, alt, order and ids stay the CMS's. Any other file, including a better future upload for the same record, is kept (CMS wins). Applies to Home, Solutions and Industries clients. Carousel component, marquee, speed, direction, hover, reduced motion: untouched (`git diff` shows none of those files).

Also fixed the scrambled **alt text** of three fallback entries (`ncsi.svg`, `manpower.svg`, `paew.svg` hold other logos than their names say); alt now matches the image (EN and AR locale files, 3 lines each).

| Client (image content) | Figma raw | CMS record / previous upload | New asset | Format | Verified |
|---|---|---|---|---|---|
| Ministry of Health | 636:23087 | 9709 `Ministry-of-Health-Oman.png` 111x57 | `moh.svg` | SVG wrapper of 400x205 PNG | visual 1:1 + live decode |
| Telecom. Regulatory Authority | 636:23089 | 9711 `Telecommunications-Regulatory-Authority.png` 115x59 | `tra.svg` | same | same |
| Asyad | 636:23093 | 9713 `Asyad.png` 111x57 | `asyad.svg` | same | same |
| Public Authority for Electricity & Water | 636:23095 | 9714 `...Authority-1.png` 115x59 | `electricity-water.png` | PNG 400x205 | same |
| National Centre for Statistics & Information | 636:23099-23109 row | 9715 `Asyad-1.png` 111x57 | `paew.svg` (misnamed file) | SVG wrapper | same |
| Oman Post | row | 9716 `div.png` 119x88 | `oman-post.svg` | same | same |
| Ministry of Manpower | row | 9720 `Asyad-2.png` 151x77 | `ncsi.svg` (misnamed file) | same | same |
| Public Authority for Social Insurance | row | 9723 `Asyad-3.png` 143x73 | `manpower.svg` (misnamed file) | same | same |
| Al Raffd Fund | row | 9725 `Asyad-4.png` 115x59 | `al-raffd-fund.svg` | same | same |
| Public Authority for Consumer Protection | row | 9727 `Asyad-5.png` 135x69 | `consumer-protection.svg` | same | same |

(The Figma frames 636:23099-23109 are all named "Asyad"; the match is by visual comparison of each CMS file against each Figma raw image, not by name.)

**Remaining CMS dependencies (not changed on purpose).**
1. 8 technology-partner records (Ducont, Dubai Technologies, Dion, CX, Avaya, Aspect, Konnect Insights, and 9729 titled "Asyad" that shows the Elevatus logo) are classified `clientType: client` in the CMS. Figma shows only the 10 above, so the carousel runs as a ticker of 18 and these 8 (86x44) lead it and still look soft. Fix in WordPress: reclassify them as `partner` (with `row` 1/2). Not guessed or filtered in code; one option if the owner wants it is an explicit allow-list, which would be an editorial rule.
2. Record titles/alt do not match their images for 9727 ("Asyad" shows Consumer Protection), 9723 ("Authority for Social Security"), 9725 ("Wealth Fund" shows Al Raffd Fund); CMS-owned alt text is kept.

### Careers Apply button

**Root cause.** `components/sections/careers/vacancies.tsx` rendered every Apply as a hard-coded `<button disabled>` ("no approved destination yet", PQA-033), and the Careers query never selected the portal fields. It was not a form guard, feature flag or Turnstile check; those are unrelated and untouched.

**Fields** (verified read-only against `https://cms.infoline.om/graphql`, `careers.careersCoreContent`): `portalLabel`, `portalUrl` (also `portalDescription`, not used). Current values: record 9707 "Quality Assurance Specialist" `portalLabel: "Apply"`, `portalUrl: "https://cms.infoline.om/"`; 9706, 9625 same; 9636 `https://cms.infoline.om/careers/`; Arabic 9649 / 9648 carry Arabic sentences as label.

**Change.** Query selects both fields (`lib/wp/queries.ts`); `normalizeCareer` trims the label and keeps the URL only if it is an absolute `http(s)` URL (javascript:, mailto:, root-relative, protocol-relative, blank become null); `Vacancy` carries them; the row renders `<a href target="_blank" rel="noopener noreferrer">` with the same classes (plus hover colour and focus ring). No URL: the previous disabled control stays (safe unavailable state). Nothing is hard-coded; a changed CMS URL needs no code change. English shows the CMS label; Arabic keeps its localized column label (the Arabic CMS labels are sentences, not a button label). It is plain navigation: no form, mutation, Turnstile or submission path was touched, and the form-submission restrictions are unchanged.

### Verification

- Unit: 1,694 passed (new: URL validation table, Apply link/disabled/Arabic render, Figma override incl. CMS-precedence, stub fixture shape).
- E2E (isolated stub): careers + home clients, 44 passed incl. marquee motion allowed / reduced; Apply spec now checks the link, `rel`, single line, no overflow and click + Enter navigation to the CMS URL (route intercepted, portal never contacted).
- Live CMS, local dev, read-only: QA Specialist Apply `href` = `https://cms.infoline.om/` exactly; click and Enter each opened that URL (intercepted); 0 forms; 390px no horizontal overflow; Arabic `dir=rtl`, localized label, same URLs. Home carousel: the ten Figma assets decode (SVG wrappers over 400x205 PNG; one PNG via optimizer 256x131 at 135 css px), no broken images.
- `tsc --noEmit` clean, eslint 0 errors (pre-existing warnings), `npm run build` succeeds.
- Not done: a pixel-level high-DPR screenshot comparison; sharpness rests on the 400px source being about 3x the 135px display size.

### Clients carousel, final correction (temporary exclusion of misclassified partners)

`lib/clients.ts`, `MISCLASSIFIED_PARTNERS` / `isMisclassifiedPartner`. Eight records are classified `client` in WordPress but are technology partners (not in Figma 636:23080): 9743 Ducont, 9741 Dubai Technologies, 9739 Dion, 9737 CX, 9735 Avaya, 9733 Aspect, 9731 Konnect Insights, 9729 (titled "Asyad", shows the Elevatus logo). A record is dropped from the **Clients** list only while it is exactly that record id (or the id of its Polylang English translation) AND still carries the recorded upload file (`/wp-content/uploads/2026/09/<file>.png`). Never by name. It is inert once the CMS is corrected (reclassified as `partner`, or a different logo uploaded), new client records are unaffected, and Partners / other collections are not touched. **Remove the block when the CMS is fixed.** Result: ten approved logos, static row (not ticker), the carousel component and motion code are unchanged.

Also: when a Figma original replaces a known low-resolution upload, the alt describes that image (verified locale alt list) because some CMS titles name another organisation (9727 "Asyad" holds the Consumer Protection logo). Any other CMS alt is kept. The `/assets/clients/*.svg` files are SVG wrappers around 400x205 raster PNGs, not vector artwork; the three misnamed files were not renamed.

### Home clients carousel: motion preserved with the ten approved logos

**Previous deployment (kept):** `dpl_ET1fVhCVKs5Ew1yrVrUgnJmdtMKK`, https://infoline-preview-demo-d4wxj6iff-alimonapours-projects.vercel.app, source `a111f76`. Accepted baseline for motion: `8900388` (18 CMS logos, ticker).

**Root cause.** `Home > Clients` chose the existing ticker only when `logos.length > MAX_STATIC_ROW (10)`. With the eight misclassified partners excluded the CMS list has exactly 10, so Home fell back to the static row and the carousel stopped moving. The marquee component was never changed.

**Correction** (`components/sections/home-1/clients.tsx`, one condition). When the logos come from the live CMS (`status === "ok"`) the ticker is used from 10 logos up (`>= MAX_STATIC_ROW`). The empty/failed-CMS fallback list (also 10) and short CMS lists keep the original static row; above 10 nothing changes. The marquee, duration formula (`max(30, n*3)` = 3 s per logo), gap, image size, hover/pause and reduced-motion code are untouched; the existing duplication produces the loop (the second set is `aria-hidden`, not a second CMS record). Solutions and Industries use their own components and are unchanged.

**Measured (local, live CMS, EN):** ticker active, moves left, 10 unique visible logos + 10 hidden loop copies, 88 px high, no broken images, no overflow, no console errors, reduced motion shows the wrapped 10, desktop 1440 and mobile 390. Speed: 60.9 px/s now (one set = 1,787 px over 30 s). The baseline ran 18 logos including eight 172 px partner logos: (1,787 + 8x220) / 54 s = 65.7 px/s (computed from the same formula). The per-logo cadence (3 s/logo) is identical; the roughly 7% px/s difference exists only because the wider partner logos are gone. The duration formula was deliberately not tuned.

---

## Owner Visual QA — Home and Footer Corrections

Frontend only, uncommitted. No WordPress, environment, protection or deployment change. Figma: `auWXeXpbLl7wo8NCAirbMU`, Home AFTER `636:22565`. Evidence: local render against the live CMS (read-only), EN 1440 + 390, AR lightweight; screenshots in `hero-qa/vis-owner/`. Animation code unchanged except as noted under VIS-03.

| ID | Figma node | Discrepancy / root cause | Correction | CMS behaviour | Verification | Remaining |
|---|---|---|---|---|---|---|
| VIS-01 Hero stats | 636:22576 | Rail omitted: `stats` fallback was deliberately empty (CMS-H3, awaiting approval) | `previewStatsFallback` in `lib/home-settings.ts`: the four exact Figma figures (22 yrs / 68 / 400+ / 6M+), English only, used only when the CMS has no valid stats and `VERCEL_ENV !== "production"` (same convention as `home-variant.ts`). Existing `Hero` rail reused | Valid CMS stats win; Production keeps the restriction (empty); Arabic gets none (Figma has no Arabic figures). Owner request to show in Preview is not client approval | Render: four columns, small `yrs`, labels match; unit tests (exact values, Production off, AR off, precedence) | Production still needs Management/Operations approval (CT-06) |
| VIS-02 What We Do icons | 636:22632 … 636:22714 | Live CMS: all eight service records carry the same `customer-service-02.png` | `resolveServiceIcon` (`lib/cms-placeholders.ts`): exact slug + exact shared file → Figma SVG in `public/assets/home-1/services/` | Any other CMS icon is kept; catalogue page unchanged | Render: eight distinct icons, 36px | Ninth capability (Managed Branch & Retail, 636:22714) has no CMS service record; icon asset is ready, no record was added |
| VIS-03 Industries collapsed crop | 636:22791 … 636:22815 | Figma draws each pill from the same 16:9 photo at card height with a per-card offset; code used one centre crop | `sectorCollapsedFocusX` (65.4 / 61.6 / 38.5 / 38.5 %, others centre) → `object-position` on desktop pills, only for the approved Figma photo. Existing 1.2 s image transition now also eases `object-position` (needed so the crop does not snap while the card springs open); scale, timing, easing unchanged | A CMS photo keeps the centre crop | Render: initial and expanded states EN 1440, 390 unchanged | Figma shows 5 pills; the live CMS has a test duplicate "Banking Insurance & Fintech 2" (CMS correction) |
| VIS-04 Sector icons | 636:22786 … 636:22819 | CMS `sectorIcon` is null on every record → neutral glyph | `sectorFigmaIcon`: six approved English slugs only, exported Figma SVGs, only while CMS icon is empty | CMS icon wins; Arabic and unapproved records unmapped | Render: six distinct icons, expanded and collapsed; AR shows none | — |
| VIS-05 What Changes | 636:22832, 22865, 22894, marks 22838/22870/22899 | Lucide `Ban` / chart icons differ; Lucide X/check span 7/9 px vs Figma 10.7 px | Exact Figma SVGs for Without and Impact (`public/assets/home-1/changes`); marks redrawn with the Figma paths. With-Infoline icon untouched | static | Render matches Figma | — |
| VIS-06 Three Ways | 636:22932 / 22960 / 22988 | Figma: black stroke ×3 layers with `mix-blend-mode: overlay` over the tinted tile (gives blue / indigo / gold); code: flat black Lucide at 20 px | Exported layers stacked ×3 with `mix-blend-overlay`, 26 px, tile isolated; section-scoped | static | Render: blue, indigo, gold | Solutions catalogue icons use a separate brand-blue mask; not changed |
| VIS-07 Footer socials | 636:22767 | Five icons rendered | `footerSocials` in the footer: platform ids `x`, `linkedin`, `facebook`, in that order. Explicit Footer presentation requirement | URLs stay CMS-owned; Instagram/YouTube remain in WordPress; Contact rail untouched | Render EN + AR: exactly three links, CMS URLs, `_blank` | — |

### About corrections (VIS-08 .. VIS-10)

Frontend only, uncommitted. Figma About AFTER `636:23110`. Evidence: local render against the live CMS (read-only), EN 1440 + 390, AR lightweight; `hero-qa/vis-owner/about-*-1440.png`, `about-*-390.png`.

| ID | Figma node | Root cause | Correction | CMS behaviour | Verification | Remaining |
|---|---|---|---|---|---|---|
| VIS-08 Who We Are | 636:23186 | CMS heading is one plain string and there is no accent field; live About fields are empty so the locale fallback renders | `lib/heading-accent.ts` `accentSegments`: exact-string rule, only "Infoline," (comma included) gets `text-brandblue-500` (#1c97d4) through the existing `MaskText` segments (no HTML injection) | Any other heading, including a later CMS edit or Arabic, renders plain | Computed colour `rgb(28,151,212)`; wrapping unchanged EN 1440 + 390; unit test | A Backend accent field would remove the exact-string rule |
| VIS-09 Quality credentials | 636:23201 | Same | Same helper: "ISO 9001:2015" and "COPC-certified" accented; wording, logos and COPC disclaimer unchanged | Same | Same | Same |
| VIS-10 Leadership | 636:23302, 23303, 23321, 23413, 23372, 23424-23428 | Section was hidden: CMS leadership is empty, the contract has no group field and no fallback existed (personal data awaiting approval) | `lib/about-leadership-fallback.ts`: Board of Directors (Chairman + 4 members) and Executive Leadership (CEO + 4), composed circular portraits in `public/assets/about/leadership/`; `GroupBox` layout in `components/sections/about/leadership.tsx` | CMS members always win and are never grouped or mixed with the fallback; Board/Executive grouping exists only in the Figma fallback; no new Backend fields | Rendered at 1440 and 390, 10 portraits load, no overflow, 0 console errors; AR shows nothing | Management/HR approval of names, titles and portraits is required before Production; Arabic content not invented |

**Preview gate.** `lib/preview-content.ts` `isPreviewContentAllowed`: open only for `VERCEL_ENV` `preview`/`development`, or unset with `NODE_ENV` not `production`. Closed for Production, unknown `VERCEL_ENV` values and self-hosted production builds. VIS-01 (Hero stats) now uses the same gate, which is stricter than the earlier `VERCEL_ENV !== "production"`. This is not Production approval.

### Solutions corrections (VIS-11 nine-service audit, VIS-12 service icon parity)

Frontend only, uncommitted. Figma: Solutions AFTER `636:18934`, Service panels NEW DESIGN `636:21781` (panel `Service row — NN` nodes). Evidence: local render against the live CMS (read-only), EN 1440 + 390, AR lightweight; `hero-qa/vis-owner/solutions-06-workforce-1440.png`, `solutions-09-managed-1440.png`, `solutions-09-managed-390.png`.

**Findings common to VIS-11 / VIS-12.**
- Live CMS: eight English Solution records, no Managed Branch & Retail record. All eight carry the same icon file `customer-service-02.png` (the CX Operations icon), so every panel showed the headset. Headline and summary per service equal the Figma text (existing fallback, the CMS fields are empty). CTA labels for 01 and 09 were read from the Figma button; labels 02-08 come from the earlier Figma-sourced fallback and are consistent with the Figma button widths (not re-read node by node). The photos for 01-08 were already the Figma photos.
- NEW DESIGN removes the "What this covers" body block that AFTER 636:19068 shows for service 01; the catalogue already renders no body, so nothing changed.
- Rail: Figma rows are 52 px with the 18 px text offset and one-line labels. The code's `px-[18px]` + 2 px border gave 20 px and wrapped service 09 ("Managed Branch & Retail Services") onto two lines.

| Service | Figma node (icon / panel) | Current state | Root cause | Fix | Verification | Status |
|---|---|---|---|---|---|---|
| 01 CX Operations | 636:21842 `customer-service-02` / 636:21836 | Shared placeholder icon (correct by chance); chips, headline, summary, CTA, photo match | n/a | Figma SVG for consistency | Icon 24 px, `rgb(28,151,212)` | Done. CMS record + CMS chips |
| 02 CX Transformation | 636:21929 `chart-evaluation` / 636:21923 | Headset icon instead of chart | Shared CMS placeholder | `resolveSolutionIcon` -> `/assets/solutions/icons/cx-transformation.svg` | Rendered desktop + mobile | Icon done. Chips: see below |
| 03 Quality as a Service | 636:22016 `certificate-01` / 636:22010 | Headset | same | quality-as-a-service.svg | same | Icon done. Chips: see below |
| 04 Training as a Service | 636:22103 `mortarboard-02` / 636:22097 | Headset | same | training-as-a-service.svg | same | Icon done. Chips: see below |
| 05 Business Intelligence | 636:22190 `ai-brain-04` / 636:22184 | Headset | same | business-intelligence.svg | same | Icon done. Chips: see below |
| 06 Workforce Management | 636:22277 `workflow-square-10` / 636:22271 | Headset | same | workforce-management.svg | same | Icon done. Chips: see below |
| 07 Technology Services | 636:22364 `bash` / 636:22358 | Headset | same | technology-services.svg | same | Icon done. Chips: see below |
| 08 HR Outsourcing | 636:22451 `user-group-02` / 636:22445 | Headset | same | hr-outsourcing.svg | same | Icon done. Chips: see below |
| 09 Managed Branch & Retail Services | 636:22538 `folder-git-2` / 636:22532 | Not a panel: a link row to `/solutions/managed-branch-retail` | No Solution record in the CMS | `withManagedBranchPanel`: Figma copy (headline, summary, "Talk to Our Team"), Figma icon, Figma photo (`panels/managed-branch-retail.webp`, 636:22564) as a normal ninth panel | Desktop panel + mobile accordion render; rail label on one line | Done for English Preview. Fallback, not CMS (see below) |

**Icon override rule (VIS-12).** `resolveSolutionIcon` (`lib/cms-placeholders.ts`) replaces only the exact shared file `customer-service-02.png`, per base slug (Polylang copies included), with the record's own Figma SVG (`public/assets/solutions/icons/`, 24 px, fill `#1C97D4`, rendered through the existing `CmsIcon` mask in `text-brandblue-500` = `#1c97d4`). Any other CMS icon wins. It is applied in `withSolutionIcons` on the Solutions page pipeline only: `toServices` still returns the CMS value, so Home's own icons (VIS-02) are unaffected (unit test).

**Ninth service.** Rendered as an in-card panel only for English when `isPreviewContentAllowed()` (Preview/development; closed on Production, unknown hosts and self-hosted production builds, same gate as the Hero stats and Leadership). A published CMS record always replaces it and the link entry returns on Production and in Arabic (no Figma Arabic). The standalone route `/solutions/managed-branch-retail` is unchanged and still reachable. Not Production approval.

**Open decisions and dependencies.**
- Chips (designer / CMS): in Figma every NEW DESIGN panel repeats the CX Operations chip set (Voice, Live chat, WhatsApp, IVR, Email, Ticketing, "Standard service level 80/20 and 90/30", "24/7 live on three accounts"). The CMS holds real tags only on CX Operations (identical to Figma); the other seven records still carry unrelated legacy pillar tags (HR/Payroll, Contact Centre Outsourcing, ERP, ...). Neither set was changed: applying the Figma chips to 02-09 would publish placeholder text, and rewriting CMS tags is a content task. The designer must supply per-service chips and the Content Team must replace the legacy tags. The ninth panel shows no chips.
- CTA destinations: all CTAs fall back to `/contact` (the CMS CTA URLs are legacy pillar paths or the CMS host).
- Home "What we do" still shows eight services (no CMS record); not changed in this pass.
- Rail secondary lines (family) are hidden in Figma (`hidden="true"`) and are not shown.

### Industries corrections (VIS-13 Hero inventory, VIS-14 Six Sector Groups, VIS-15 sector photography)

Frontend only, uncommitted. Figma: Industries AFTER `636:23524` (Hero list 636:23672-23688; cards 636:23730 / 23581 / 23525 / 23609 / 23553 / 23635; photos `Rectangle 109` 636:23757 / 23608 / 23552 / 23634 / 23580 / 23662). Evidence: local render against the live CMS (read-only) at EN 1440 and 390 (DPR 2), reduced motion, AR lightweight; `hero-qa/vis-owner/industries-*-1440-dpr2.png`, `industries-banking-390-dpr2.png`.

**Root causes.**
- VIS-13 / VIS-14: the live CMS holds seven published English Industry records. Record **10020** "Banking Insurance & Fintech 2" (`/industry/banking-insurance-fintech-2/`, created 2026-11-10, no `menu_order`, no translation link) is a test copy of record 9603: same featured image (`Rectangle-109-2.png`), five tags, intro and button. The Hero list and the cards both read `getIndustriesPageData().sectors`, so both showed seven.
- VIS-15: the six English records still carry `Rectangle-109*.png` (378x458 uploads; `-4` is reused by Logistics and Real Estate), which the earlier exact-file rule already replaced by local Figma photos. Those local photos were 1600x893 WebP downscales of the Figma fills (2880x1607). The card used `<Image width={378}>` with no `sizes`, so Next served 384/768 px wide variants of a 16:9 photo that `object-cover` crops to a 378x458 box; at DPR 2 the visible crop needs about 1628 px of image width, so it was upscaled about 2x.

**Corrections.**
| Item | Fix |
|---|---|
| Extra record (VIS-13/14) | `isKnownTestSectorRecord` (`lib/cms-placeholders.ts`): excluded only while database id 10020, URI and exact title all match; called from `usableIndustries`, so the Hero list, the cards and the Home rail share one inventory, with no count limit and no suffix pattern. TEMPORARY: delete it when 10020 is unpublished (a unit test covers that). Numbering and order then come from the existing rule (01-06) |
| Titles (VIS-13/14) | `withFigmaSectorCopy` (Industries page only): exact stale CMS title -> Figma label ("Banking Insurance & Fintech" -> "Banking, Insurance & Fintech", "Logistics, Transport & Tourism" -> "...Tourism, Aviation"); feeds Hero and cards alike |
| Card text (VIS-14) | Logistics "More detail" gains the Figma Aviation sentence (exact stale string only); Telecom tags reordered to Figma order (only when the set equals the Figma set). Headline / CTA label come from the existing Figma fallback. Everything else already equals Figma (verified: titles, headlines, More detail, tags, CTA labels, numbers) |
| Photos (VIS-15) | The six originals re-exported from the Figma fills at 2880x1607 (full resolution), WebP q88, 104-135 KB each, replacing the 1600x893 files in place (`public/assets/industries/sectors`; identity verified against the old files, mean pixel difference about 1). `sizes="(min-width: 1024px) 814px, 130vw"` on the card photo, so a 1920 px variant is served on desktop DPR 2 (about 1.2x supersampled, was about 2x upscaled) and 1080 px on mobile |

**Photo mapping (identical to the existing mapping, now at full resolution).** 01 Telecom (man beside rack) 636:23757; 02 Government (woman seated, man standing) 636:23608; 03 Banking (two seated at a round table) 636:23552; 04 Utilities (two standing at a table) 636:23634; 05 Logistics (two seated with luggage) 636:23580; 06 Real Estate (two with shopping bags) 636:23662. A different CMS photo still wins; the Home rail uses the same files (same aspect ratio, so its approved crops, per-sector `object-position` and transitions are unchanged).

**Animation.** No animation, sticky, perspective, tilt or recede code changed. Verified in the browser: cards stay `position: sticky` at 104 px, `stack-recede` still scales every card to 0.92 at the end of the stack on six cards, mobile has no sticky, reduced motion sets `animation: none` with no transform, and the hero anchors land the card at 104 px. E2E `tests/e2e/industries` (46) and `tests/e2e/motion` pass. One e2e assertion was adjusted: "card photos load" now uses `decode()`, because the stub's 1x1 fixture photo gets a density-corrected `naturalWidth` of 0 under the new `sizes` srcset.

**Remaining CMS dependencies.** Unpublish record 10020 (then remove the workaround). Replace the CMS `Rectangle-109*.png` featured images with the full-resolution Figma photos (otherwise the exact-file rule keeps substituting). The CMS titles/intro/tag order above should be updated to the Figma values. CTA destinations: the CMS URLs point at the CMS host, so the buttons fall back to `/contact`; Figma gives no destination. Arabic keeps its three legacy records (no translations invented).

### Shared Footer final copy (VIS-16)

Frontend only, uncommitted. Figma: Shared AFTER `636:19287` (BEFORE `636:19231`, audit `636:19347`). Evidence: local render against the live CMS (read-only, `cms.infoline.om`, 2026-12-02) at EN 1440 and 390 and AR 1440: `hero-qa/vis-owner/footer-en-1440.png`, `footer-en-390.png`, `footer-ar-1440.png`. Orange BEFORE FLAGs were treated as questions, not instructions: nothing was added for Company profile, registered office, Omantel copyright, HR & people or the Header.

**Already correct (verified in the rendered footer and the live FOOTER / LEGAL menus).**
CTA band (heading "Start with the outcome you need.", description, button "Talk to an expert", destination `/en/contact` unchanged); tagline (three lines); "Connect with us" with exactly X, LinkedIn and Facebook; all column titles and links except the one below; "Get in touch" (corrected in the earlier pass, `toFooterColumns`); "© 2026 INFOLINE LLC" (dynamic year unchanged); "Privacy policy" and "Terms & Conditions" (the live LEGAL menu already says "Privacy policy"; the capitalised "Privacy Policy" is only the legal page's own H1, which is not a footer layer).

**Actual discrepancy found.** One: the live FOOTER item 9967 is labelled "Partnership inquiry"; Figma says "Partnership enquiry".

**Correction.** `lib/menu-model.ts` `toFooterColumns`: the exact label "Partnership inquiry" becomes "Partnership enquiry", only for a link inside the "Get in Touch"/"Get in touch" column. Destination, target, order and every other label stay the CMS's. No global spelling replacement.

**CMS precedence.** An edited label (e.g. "Partnership inquiry form"), the same label in another column, and an already-correct "Partnership enquiry" are all left as the CMS has them, so a later CMS edit wins and the override simply stops matching. Arabic labels are untouched.

**Tests.** `tests/unit/navigation/navigation.test.ts` (updated assertion + new scope test), `tests/e2e/support/menus.ts` (displayed-label helper). Focused unit run: navigation, navigation-ui, footer-top-band, site-settings-ui: 40 passed; `tsc` and eslint on the changed files clean. The e2e navigation specs were not re-run in this pass (they need the isolated build, which is deferred to the combined validation).

**Visual.** EN 1440 and 390: text, three social icons, layout and CTA background as before, no horizontal overflow, 0 console errors. AR 1440: RTL, three social icons, Arabic copy unchanged, no overflow.

**Remaining dependencies.** In WordPress, change footer item 9967 to "Partnership enquiry" (then the override is inert) and menu item 9966 to "Get in touch". The Header, company profile, registered office, Omantel copyright wording and HR & people link remain client decisions.

### Insights themes, Contact routes, Contact social (VIS-17, VIS-18, VIS-19)

Frontend only, uncommitted. Figma: Insights AFTER `636:20346`, Contact AFTER `636:21363`. Evidence: local render against the live CMS (read-only, 2026-12-02) at EN 1440 and 390, AR 1440: `hero-qa/vis-owner/insights-themes-{1440,390}.png`, `contact-routes-{1440,390}.png`, `contact-follow-{1440,390}.png`.

**VIS-17 Insights Content Themes.** Nodes (inside Frame 27 50x50): user-group-02 `636:20398`, energy `636:20406`, artificial-intelligence-04 `636:20414`, rocket-01 `636:20422`. Root cause: static lucide glyphs (`Users`, `Zap`, `Cpu`, `Rocket`) stood in for the Figma artwork, in a 1.5-stroke blue on a white circle with a pale border. Final: the four Figma SVG exports (28x28, colour `#157AAC` baked in) in `public/assets/insights/themes/`, shown in the Figma circle (50px, `#ecf4f9`, 2px white border, `drop-shadow 0 8 6 rgba(71,75,85,.08)`). Layout, copy, background pattern, stagger and responsive grid unchanged. Icons are static decoration, so no CMS involvement.

**VIS-18 Contact Choose your route.** Nodes: briefcase-06 `636:21380`, cursor-in-window `636:21389`, user-multiple `636:21398`, megaphone-02 `636:21407` (each in a 40px Background `636:21379/21388/21397/21406`). Root cause: lucide stand-ins (`Mail`, `MonitorSmartphone`, `Handshake`, `Users`). Final: `components/sections/contact/route-icons.tsx`, the Figma path data unchanged with fill `currentColor`, so the existing state classes colour it: active circle `#1c97d4` with a white icon, inactive circle `#eceff1` with `#607d8b` (the site tokens `brandblue-500` / `slate-500` already equal the Figma values, so the state styling is unchanged). The active style follows the selected route (not hardcoded to A). Selection state, `aria-pressed`, click and keyboard, route links, form, spotlight and tap animation untouched; no form code changed and nothing was submitted.

**VIS-19 Contact Follow us.** Node: Frame 16 `636:21503` (LinkedIn, X, Facebook). Root cause: the rail rendered every CMS social record (the live CMS holds LinkedIn, X, Instagram, Facebook, YouTube). Final: `contactSocials` / `CONTACT_SOCIAL_PLATFORMS = [linkedin, x, facebook]` in `lib/contact-details.ts`, selected by the stable platform id, first record per platform, CMS URL and label untouched; independent of the footer list (`x, linkedin, facebook`, unchanged). Nothing deleted in WordPress; Instagram and YouTube simply are not shown in this section; the card hides when none of the three exist.

**Observed, not changed.** Figma draws the Follow us circles `#eceff1` with `#455a64` glyphs (16-20px); the site uses `slate-100` (`#cfd8dc`) with `slate-500` and 18px glyphs. Left as is per the brief (preserve circle, size, hover); a one-class change if the designer wants exact parity.

**Tests.** `tests/unit/components/contact-insights-icons.test.tsx` (10): theme icon order, files, colour and circle; route icon mapping, `currentColor`, active/inactive on every selection; social selection, order, URLs, external-link attributes, footer order regression. `site-settings-ui` Rail assertion updated from five to the three approved links. Run together with footer-top-band, navigation-ui and runtime-preservation: pass; `tsc` and eslint clean.

**Remaining dependencies.** None for these three. The Follow us colour decision above; WordPress still holds the Instagram and YouTube records (intentionally untouched).

## Consolidated acceptance (QA-01 to QA-08)

Branch `feature/home-2-redesign`, baseline `14ca1fc`. Frontend only; one local commit; Figma remains the sole design source.

| Item | Result |
|---|---|
| QA-01 Contact Follow us | Figma `636:21503`: circles `#eceff1` (`slate-50`), glyphs `#455a64` (`slate-700`), LinkedIn 16x16, X 19.57x20, Facebook 10.3854x20. `components/sections/contact/social-glyphs.tsx` (exported paths, `currentColor`), used only by the Contact rail; the Footer keeps its own icons, order and styling. Order, CMS URLs, labels, `target`/`rel` and hover unchanged |
| QA-02 Ninth Home capability | Figma Home `636:22712`: "Managed Branch & Retail" / "Your branches, run as one managed operation." / icon `folder-git-2` `636:22714` (byte-identical to `public/assets/home-1/services/managed-branch-retail.svg`). `withManagedBranchCapability` (`lib/home.ts`): English only, same `isPreviewContentAllowed()` gate as the Solutions ninth panel, appended last (Figma order), links to the existing `/solutions#cat-managed-branch-retail`, never added when a CMS record (`managed-branch-retail` or `-N`) exists. Grid: nine cards are the uniform 3x3 of Figma `636:22628`; eight keep the two wide cards. No Arabic copy, no new destination |
| QA-03/04 Publication safety | Verified on real server renders against the live CMS (see below), not only the helper. Approvals remain external |
| QA-05 Industries crop transition | The added `object-position` transition now has `motion-reduce:transition-[transform]`: reduced-motion users keep only the original transform transition and the crop switches without animating. Spring, scale zoom, 1.2s timing and easing unchanged |
| QA-06 Sector photos | Each of the six shipped files compared numerically with its Figma fill (`Rectangle 109` `636:23757` Telecom, `23608` Government, `23552` Banking, `23634` Utilities, `23580` Logistics, `23662` Real Estate; card titles read from the card trees): own-fill difference 1.3-2.0 vs at least 10 against every other sector. No asset mismatch; the ledger references were already correct. All six are 2880x1607; Home and Industries use the same files |
| QA-07 Solutions CTA labels | The nine Button layers `636:21867, 21954, 22041, 22128, 22215, 22302, 22389, 22476, 22563` read directly: Discuss Your CX Operation, Book a CX Workshop, Discuss Quality, Build a Training Programme, Discuss BI & Reporting, Discuss Workforce Planning, Explore Technology Services, Discuss HR Outsourcing, Talk to Our Team. The fallbacks already equal them (locked by a test). Live records 02-08 still carry the legacy label "Explore pillar" with legacy pillar URLs, which the existing safe fallback replaces |
| QA-08 Vendor Registration test | The final full unit run passed (it was not reproduced); the 59 form/vendor tests were also repeated five times without a failure. The original failure details were not preserved, so a root cause is not established |

**Environment behaviour (`next start` of the production build, live CMS, 2026-12-02).**

| `VERCEL_ENV` | Home 9th card | Hero stats | Leadership | Solutions ninth panel |
|---|---|---|---|---|
| `preview` | shown | shown | shown | shown |
| `development` | shown | shown | shown | shown |
| `production` | hidden | hidden | hidden | hidden |
| `staging` (unknown) | hidden | hidden | hidden | hidden |
| unset, production build (self-hosted) | hidden | hidden | hidden | hidden |

Arabic shows none of it in any environment. A published CMS record keeps precedence.

**Validation.** `tsc` clean; ESLint 0 errors on the changed files; full unit suite 96 files / 1,775 tests passed; production builds (isolated and `npm run build`) succeeded; targeted E2E (about, careers, cms, contact, home, i18n, industries, layout, motion, navigation, solutions, typography): 591 tests, 580 passed, 11 skipped (the intentionally disabled Careers application-form tests), 0 failed after fixing two stale specs: `contact/site-settings.spec.ts` (still expected Instagram and YouTube in the Contact rail and Footer, which VIS-05/VIS-19 removed) and `contact/careers-application.spec.ts` (still expected disabled Apply buttons; since `a111f76` a role with a CMS portal URL shows a working link). Both were re-run after the fix: 9 passed.

**Remaining external dependencies.** CMS record 10020 awaiting unpublishing; technology partners classified incorrectly and client logo titles/alt text; the missing Managed Branch & Retail CMS record; service-specific chips and verified CTA destinations (live records 02-08 still carry "Explore pillar" and legacy pillar URLs); CMS images and outdated copy (footer item 9967, menu item 9966, Industries titles/intro/tag order); publication approvals (Hero statistics CT-06 Management/Operations, Leadership names/positions/portraits Management/HR, Managed Branch & Retail); Arabic content gaps; optional Backend heading-accent and Leadership grouping fields; the approved company profile PDF.
