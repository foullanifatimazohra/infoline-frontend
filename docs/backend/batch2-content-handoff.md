# Batch 2 content handoff (Figma AFTER frames, finalised 2026-12-01)

Sources actually read:

- Figma file `auWXeXpbLl7wo8NCAirbMU`: service panels `636:21781` (all nine rows), Contact AFTER
  `636:21363` (full layer tree), and every audit-annotation frame
  (`636:19347`, `19433`, `19618`, `19779`, `19928`, `20620`, `21579`, `21666`, `24081`).
- Client documents in `designer-handoff-dec01\content\`: 01 Home, 03 Solutions, 06 Insights &
  Case Studies, 07 Careers, 08 Contact, 09 Managed Branch were read in full; 02 About, 04
  Industries and 05 Why Infoline were read for the items the annotations mark CHANGED.
- Stock library `designer-handoff-dec01\stock\` (60 originals + `Previews\`).

"EN/AR" below means both languages exist in the cited document. Arabic is only ever taken from
the client document; none was written by the frontend team.

## 1. Frontend changes delivered (code)

| Area | Change | Source |
|---|---|---|
| Solutions catalogue | "What this covers" block removed; rail rows single-line (family subtitle no longer shown), 52px rows; card 468px; photo 290x420 centre `object-cover`; icon no longer adds ~7px under it | Figma `636:21781`; annotations "REMOVED / HIDDEN / CHANGED all 9 panels" |
| Contact route A | Description is now "Tell us what needs to improve: CX, quality, workforce, reporting, technology or a full operating model." (EN) and the client Arabic "شاركنا التحدي الذي تسعى لمعالجته …" (AR) | Doc 08 "For clients" (EN/AR); Figma `636:21384` |
| Test stub | `solution` / `solution-icon` media now serve a repo icon and photo instead of a 1x1 pixel; optional `CMS_STUB_SOLUTION_PHOTO` env override for visual checks | test-only |

Everything else in the AFTER frames that differs from the BEFORE frames is CMS-owned or already
in the code (verified, see section 2). Contact routes B, C, D and every other static Contact
string already match the AFTER frame exactly.

## 2. CMS content updates (editorial operations, no schema change)

| Page | Record / setting | Update | Source | Lang |
|---|---|---|---|---|
| Footer menu | footer link labels | "Get in Touch" -> "Get in touch"; "inquiry" -> "enquiry"; "Privacy Policy" -> "Privacy policy" | Figma annotation `636:19347` | EN |
| Industries | six sector records | button label "What we run here" -> "More detail" | Doc 04 ("More detail"); annotation `636:19997` | EN/AR |
| Industries | sector 05 record | name and body add "Aviation" (doc heading "Logistics, Transport & Tourism, Aviation") | Doc 04; annotations `636:20007`, `19612` | EN/AR |
| Industries | FAQ | two client answers added | Doc 04 "Common questions" | EN/AR |
| Home | industry cards | sector name matches doc 04 incl. "Aviation" | annotation `636:19612` | EN/AR |
| Solutions hub | hero text, FAQ heading | "eight" -> "nine"; hero H1 "Trusted operations. Nine ways to improve performance." | Doc 03 intro (EN/AR) | EN/AR |
| Solutions | nine service records | headline, summary and CTA per service (table in section 3) | Doc 03 (EN/AR) | EN/AR |
| Careers | learn bullets | bullet 3 restored in full; four bullets per doc | Doc 07 "Why join" (EN/AR); annotation `636:21610` | EN/AR |
| About | leadership/board | board names that were placeholders replaced; CEO name corrected ("Hamed Al Ghabshi"); doc groups names under "Executive Leadership" | Doc 02; annotations `636:19709`, `19721` | EN/AR |
| Contact | company details | phone/email consistent across the page (annotation FIXED); values themselves need MarCom confirmation (see approvals) | annotation `636:21721` | EN/AR |

## 3. Solutions service records (exact fields)

Service order for `menu_order` and Home (client documents, Figma `636:21781` agree): 1 CX Operations,
2 CX Transformation, 3 Quality as a Service, 4 Training as a Service, 5 Business Intelligence,
6 Workforce Management, 7 Technology Services, 8 HR Outsourcing, 9 Managed Branch & Retail Services.
Current CMS/stub order differs (Customer Experience, Technology, Workforce ...).

Per record: `title` = service name; `serviceHeadline`; `serviceSummary`; `ctaLabel` + `ctaUrl`
(`/contact`); `featuredImage` + alt; `icon`; `services[]` (tags). EN/AR text for every row is in
doc 03 under the service name.

| # | Headline (EN) | Summary (EN) | CTA (EN) | Photo file |
|---|---|---|---|---|
| 1 | You own the customer. We run the operation. | End-to-end operations, service level, quality, workforce and governance. | Discuss Your CX Operation | 01-cx-operations |
| 2 | Turn customer friction into a prioritised improvement plan. | Benchmark, diagnose, redesign, enable and sustain. | Book a CX Workshop | 02-cx-transformation |
| 3 | Quality you can defend. | Scorecards, sampling, calibration, root cause and re-score closure. | Discuss Quality | 03-quality-as-a-service |
| 4 | Train for the floor, not the classroom. | Needs analysis, curriculum, certification and effectiveness. | Build a Training Programme | 04-training-as-a-service |
| 5 | One version of the numbers. | Unified data, governed KPIs, dashboards and root-cause analysis. | Discuss BI & Reporting | 05-business-intelligence |
| 6 | Staff to demand, not averages. | Forecasting, capacity, scheduling, adherence and scenario planning. | Discuss Workforce Planning | 06-workforce-management |
| 7 | Connect the channels. Keep accountability clear. | Omnichannel, analytics, AI-assisted quality scoring (...), integration, hosting and support. | Explore Technology Services | 07-technology-services |
| 8 | You direct the work. We carry the employment administration. | Recruit/hire or employer-of-record style support, payroll and HR administration. | Discuss HR Outsourcing | 08-hr-outsourcing |
| 9 | Your branches, run as one managed operation. | People, operations, training, quality, workforce management, performance, governance and technology for branch and retail operations. | Talk to Our Team | 09-managed-branch-retail-services |

**Tags: no client source.** Doc 03 gives no capability tags. The six channel chips and two SLA
chips repeated on all nine panels in Figma (Voice, Live chat, WhatsApp, IVR, Email, Ticketing,
"Standard service level 80/20 and 90/30", "24/7 live on three accounts") are design placeholders,
and the SLA wording is an approval item (Operations). Leave `services[]` empty (the frontend then
shows no chips) until the client supplies per-service tags.

## 4. Media (prepared, not in the repo)

Ready-to-upload files: `handoff-batch2/service-images/` (outside git, next to the frontend repo folder, alongside `handoff-batch1/`)
(nine WebP, 1920x1072, 42-60 KB each). Each is the full 16:9 original: the panel shows it with
a centre `object-cover` crop at 290x420, which is exactly how the approved Figma renders it, so
**do not pre-crop to 580x840**. Verified match (greyscale correlation vs the Figma photo, runner-up
in brackets): 1 -> stock 51 (0.97), 2 -> 60 (0.95), 3 -> 55 (0.94), 4 -> 56 (0.94), 5 -> 57 (0.96),
6 -> 24 (0.92), 7 -> 54 (0.95), 8 -> 33 (0.97), 9 -> 36 (0.96); every runner-up was at least 0.09 lower.
Rendered panel 1 vs Figma photo region: 0.989.

- Upload to `featuredImage` of the matching EN **and AR** records (AR records currently have no photo).
- Alt text: required per image, none exists in the client docs; Content Team to write (images are
  decorative studio scenes; an empty alt is acceptable if the CMS allows it).
- Workforce Management (6): the designer's crop sits slightly right of centre; centre crop crops
  marginally differently. Acceptable; no code option exists for per-record focal points.
- Icons: transparent monochrome SVG/PNG per service (AR icon `download.png` is a solid block, replace).
- No static decorative image changed in this batch; no stock image was added to the repo.

## 5. Approval required before publishing (from the client documents)

- Home: 1,400+ employees, 68 clients, 6M transactions, 400+ agents (Management / Operations).
- Solutions: service-level and operating-model claims (Operations); AI, hosting, residency and
  security wording incl. "flags 100% of interactions ... within 24 hours" (IT / Security); HR
  Outsourcing wording (HR / Legal); **Managed Branch & Retail Services scope, wording, Arabic copy
  and CTA (Operations / Business Development)**; partner CTA and categories.
- Contact: phone, email, address, map (MarCom / Administration); vendor form and destination
  (Procurement); partnership intake (Business Development); workshop / capability-session CTAs (Commercial).
- Careers: career claims, talent network and progression wording (HR); Omanisation figures (HR / MarCom).
- Insights & Case Studies: every metric and identifying detail (Client / Commercial); named authors.

Because the Careers wording needs HR approval, the current static Arabic Careers CTA was NOT
replaced although the client Arabic exists (doc 07: "مستعد لمحطتك المهنية المقبلة؟" ...).

## 6. Client Arabic available but NOT applied (approval or scope)

Static Arabic that differs from the client document: Contact hero and routes B, C, D tags and
text (doc 08); Careers CTA (doc 07). English for these already matches. Replace them after the
Content/PM owner confirms the client Arabic is the approved text. Note doc 08 route C Arabic
has a run-together typo ("عُمانبالإضافة"): fix before use.

## 7. Conflicts and unresolved design decisions

1. **Arabic name of the ninth service has three variants**: doc 03 "الخدمات المُدارة للفروع ومنافذ البيع";
   doc 09 "خدمات إدارة الفروع والتجزئة"; current static page "خدمات الفروع والتجزئة المُدارة".
   Pick one canonical wording (also needed for the CMS record).
2. **Standalone Managed Branch page** (static, `SolutionsPage.managedBranch`): its headline
   "Technology & Governance support the operation throughout." is not doc 03's headline ("Your
   branches, run as one managed operation."), and doc 09's nine "What We Provide" areas and
   operating-model diagram ("Recruit & Onboard -> Train -> ... -> Improve", circular or flow
   diagram preferred) are not on the page. No AFTER design exists for this page and the new panel
   frame has no diagram, so nothing was built. Designer decision needed.
3. Panel chips (section 3): designer to confirm they are placeholders.
4. Industries FAQ: AFTER shows accordions expanded; the component is one-open-at-a-time. Treated
   as a static depiction; designer to confirm.
5. Home comparison table: doc 05 has two more rows than the design ("no slot"): not implemented.
6. Contact: annotation FLAG for four-route CTAs ("no CTA slot") and the "media & communications"
   card: not implemented (FLAG).

## 8. Backend dependencies

**Schema (none required by this batch).** Existing fields cover the nine panels and Contact.
Only the earlier Leadership grouping dependency stays open: doc 02 groups people under
"Executive Leadership", and no verified Backend field exists for that group.

**Editorial operations (Content Team / WordPress admin):** set `menu_order` 10..90 in the order
above on the nine EN and nine AR records; publish the ninth EN record and the missing AR
records; upload photos and icons; apply the copy edits in sections 2-3; fix footer labels.

## 9. Not approved (annotation FLAG) - no action until the client confirms

Header navigation; footer tagline and "Connect with us"; Home figures, Industries and Partners
sections; About H1, Omantel descriptor, figures, credentials, Vision & Mission, Omanisation,
company documents; Solutions hero CTAs, FAQ, Clients; Industries eyebrow and descriptor line;
Insights figures, FAQ, headings, sample articles; Careers hero CTA, Omani capability, vacancies,
general application; Contact Q&A, form, FAQ teaser; Case Studies (0 layers changed, no approved
target design).
