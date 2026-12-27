# Consolidated Release Closure: `1021848` (Demo and Production)

**Verdict: `CR_07_RELEASE_VERIFIED_WITH_OPEN_DEPENDENCIES`** (documented 2026-12-27, CR-07)

Both sites are deployed and pass the live checks. The open items in section 5 are content, IT and backend follow-ups, not faults in this release. **Item 1 needs a prompt answer, because the text is already public.**

## 1. Release identity

| Item | Demo | Production |
| --- | --- | --- |
| Address | `https://demo.infoline.om` | `https://infoline.om` |
| Source commit | `10218484b21c66ad712656a45ca52fe3557aa6d8` | same |
| Artifact | `infoline-godaddy-1021848-demo.zip` | `infoline-godaddy-1021848-production.zip` |
| Size | 65,760,578 bytes | 65,760,575 bytes |
| SHA-256 | `86983bfd150cd49d37a7567870214e148ccfc36683d2ff37592fa69446f8e44a` | `5d6e24c20c93446f5d2f822ae111efdcdc05b07b0305c5e954f8e7199b4d3e5a` |
| Form submissions | Disabled | Enabled: Service, Project, Vendor |

Branch `feature/home-2-redesign`, Next.js 16.5.3. The packages differ only in `.env.production` and **are not interchangeable**. The environment values are the same as in [`e91b478`](release-closure-e91b478.md), section 1. The `7b9a2c4` packages were never deployed and are superseded.

## 2. What changed since `2572844`

- **Home (`9afb46d`, HCU-01 to 04):** approved Arabic and English copy; comparison rows aligned across columns on desktop.
- **CMS button links (`6bb3ef9`, SOL-03):** links that start with `/en` or `/ar` resolve to the right page.
- **Case Studies (`7b9a2c4`, AVF-02, 02B, 02C):** hero photo, responsive height and results text contrast.
- **Managed Branch (`1021848`, SOL-04, 04B):** full bilingual detail page, a "Learn more" link from Solutions, and updated search descriptions.

## 3. Acceptance evidence

### 3.1 Confirmed by the project owner

- Both packages were deployed successfully to Demo and Production. Publish times were not supplied.
- Manual acceptance of HCU, AVF, SOL-04 and SOL-04B passed before packaging.

**The deployed commit is operator-confirmed.** The sites do not publish a commit, and GoDaddy's build names its files differently from a local build, so Frontend could not prove the exact SHA. The live sites do show content that exists only in `1021848`.

### 3.2 Verified live by Frontend (2026-12-27)

Chromium, read-only, one page at a time, all writes to the sites and the CMS blocked. English and Arabic; Home, Solutions, Managed Branch and Case Studies at 1440 and 390 px, the other pages at 1440 px.

| Area | Demo | Production |
| --- | --- | --- |
| Home: approved copy, row alignment, stacked mobile layout, scroll animation, nine services | Pass | Pass |
| Solutions: nine services in hero and catalogue, Managed Branch once, contact button and "Learn more" | Pass | Pass |
| Managed Branch page: headline, overview, nine areas, seven stages, title, description, contact button | Pass | Pass |
| Case Studies hero: approved photo, 810 px high at 1440 px | Pass | Pass |
| Leadership: 11 portraits, 11 biographies, a biography dialog opens and closes | Pass | Pass |
| English default, language switch, header and footer links (20 internal links return 200) | Pass | Pass |
| Canonical, hreflang, `robots.txt` and sitemap use the site's own address | Pass | Pass |
| No page errors, console errors, broken Home images, sideways overflow or `/_next/image` requests | Pass | Pass |
| Contact: Service, Project, Vendor | Submit disabled | Submit enabled |
| Contact: Careers option | Submit disabled | Button active; by design the code sends nothing (unchanged since `2572844`) |
| Careers page: no application form | Pass | Pass |
| Turnstile widget loads with the site's own public key | Pass | Pass |

### 3.3 Verified before deployment (2026-12-27)

- Lint 0 errors, type check passed, 1,893 unit tests passed. 298 targeted E2E tests passed on this code. The full E2E suite (929 passed, 11 Careers tests skipped) last ran on the code of `7b9a2c4`.
- Each ZIP was extracted, installed and built on its own; all 465 source files match the commit, and 112 of 112 checks passed per package.

### 3.4 Not performed

- No form was submitted and no full Turnstile challenge was run. The last live submissions on record are those of `e91b478`.
- The Case Studies results panel has no live CMS content, so its contrast was checked only with test data.

## 4. Rollback

**Not rehearsed.** Upload the package for the same environment, Preview, then Publish.

| Site | Package | SHA-256 |
| --- | --- | --- |
| Demo | `infoline-godaddy-2572844-demo.zip` | `936e66f4f0cae15647b33dcabc5c8112b72daa74c9180df4ae0228eba748449d` |
| Production | `infoline-godaddy-2572844-production.zip` (forms also on) | `b3978eb9f1843bc8952c7431000ea4b98fa8e27a4cfe159c75c47680370ea761` |

Both checksums were recomputed on 2026-12-27. To turn the Production forms off, rebuild from `1021848` with `NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS=true`. The other rollback rules in the `e91b478` closure, section 8, still apply.

## 5. Open dependencies

| # | Item | Owner | Status |
| --- | --- | --- | --- |
| 1 | Approval to name Globitel and Omantel on the Managed Branch page ("Technology Enablement") | PM / Client | **No approval on record, and the text is now public.** If it is refused, a text change and a new release are needed |
| 2 | Email delivery for Service, Project and Vendor | Infoline IT | Pending, no confirmation received. Check the CMS by hand until it works |
| 3 | Owner and backup for checking new enquiries | PM / Infoline | Not named |
| 4 | Turnstile backend: secret storage, rate limiting, rejection of invalid tokens; no secrets in logs | Backend / Hosting | No confirmation received |
| 5 | CMS speed: timeouts under parallel load and one 503 during testing on 2026-12-27; none in the live checks | Backend / Hosting | To investigate |
| 6 | English service button links in the CMS (below) | Content Team | Open. Visitors are not affected: the site shows its own label and links to Contact |
| 7 | SOL-02: the CMS headline "Your branches, run as one integrated operation." and its Arabic version are not in the approved document | PM / Content Team | Approval pending. Title, overview and area names match the document |
| 8 | AVF-01: portraits of Saif Al Abri and Salim Al Mamari | PM / Designer | Corrected in the CMS: new 471x516 cut-outs are live on both sites in both languages. Final visual acceptance is not on record |
| 9 | Operating model diagram (the document prefers a circular or flow diagram) | Designer | Decision pending; the seven stages are shown as tags |

**Item 6, field `ctaUrl` of the English Solutions records.** Set it to `/contact`. Where `ctaLabel` is "Explore pillar", replace the label in the same edit, or it will appear on the site.

| Current link | Records | Problem |
| --- | --- | --- |
| `/solutions/people-finance-outsourcing/` | 9678, 9676, 9403 | Page does not exist |
| `/solutions/customer-experience-bpo/` | 9677, 9674 | Page does not exist |
| `/solutions/technology-enterprise-solutions/` | 9675, 9402 | Page does not exist |
| `https://cms.infoline.om/solutions/cx-operations/` | 9401 | Points to the CMS |

Other open items carry over from the [`e91b478` closure](release-closure-e91b478.md), section 9.

## 6. Change control

This closure is documentation only. No application code, dependency, CMS content, hosting or Cloudflare setting, package or deployment was changed.
