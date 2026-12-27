# Company Demo Handoff

Audience: PM, Backend, IT/Deployment. Scope: hand-off only. Sections 1-3 and 5-7 describe the original `4515da7` hand-off. The GoDaddy image incident and the `0e5b9b9` deployment are covered in sections 4A and 4B.

**Current Demo and Production release (documented 2026-12-27): `1021848`**, deployed and verified live, with open dependencies. See section 4G and [`release-closure-1021848.md`](release-closure-1021848.md). Sections 1-6 are kept as history.

**Production forms (Service, Project, Vendor) are live with Turnstile. Email delivery is pending Infoline IT, so new inquiries must be checked in the CMS by hand.** Demo forms and all Careers applications stay disabled.

## 1. Release candidate

| Item | Value |
| --- | --- |
| Branch | `feature/home-2-redesign` |
| Release candidate SHA | `4515da7` (`fix(forms): add preview submission safety guard`) |
| Tracked tree | Clean at time of writing |
| Untracked (not part of release) | `Infoline_Figma_vs_Website_MFethi.docx`, `docs/backend/content/`, `docs/backend/design-references/`, `docs/qa/designer-reviews/`, `hero-qa/` |
| Stash | `stash@{0}` (`ac101a5 chore(tests): clean fixture formatting`) preserved, not part of release |
| Included work | Redesign + designer conformity, Sprint 1 Site Settings (`2454886`), Sprint 2 Legal (`312a85c`), Sprint 3 Vendor (`060e48f`), Sprint 4 Turnstile (`1b2fde6`, `02c7e66`), Sprint 5 SEO (`64ab0bb`), E2E gate (`afdcaf0`), Preview guard (`4515da7`) |
| Last audited Demo source | `a7bff33` (older than the candidate; the Demo does not contain Sprints 1-5) |

This document is committed on top of `4515da7`; the code release candidate remains `4515da7`.

**Personal Preview (QA reference only, not the Demo):** an access-protected Vercel Preview of `4515da7`. The SHA was verified from the clean source archive, not Vercel metadata.

## 2. Verified capabilities

Evidence: **L** = local/automated, **M** = mocked CMS stub, **D** = deployed Personal Preview (authenticated QA, read-only).

| Capability | Evidence | Note |
| --- | --- | --- |
| EN/AR rendering, RTL, responsive | L, D | Designer conformity review closed; Preview QA done |
| CMS Site Settings | M, D | Read integration; Preview read the real CMS |
| Legal pages EN/AR | M, D | Arabic copy still needs client approval |
| Vendor Registration | L, M | Local implementation; no false-success path. **Not submitted to a real backend** |
| Service / Project forms | L, M | Validation and error handling only |
| Turnstile frontend | L, M | Widget/token/reset/error handling mock-tested; **real widget not exercised on any target domain** |
| SEO metadata + CMS default social image | M, D | |
| Sitemap, robots | L, D | robots allows all and points to `${SITE_URL}/sitemap.xml` |
| CMS image optimizer (`next/image`) | D | CMS share image rendered on Preview |
| Careers applications disabled | L, D | Intentional until client supplies destinations |
| Unit (Vitest) + E2E (Playwright, CMS stub) | L, M | Gate restored in `afdcaf0`. Re-run `npm run validate` and `npm run test:e2e` on the release SHA before sign-off; counts are not restated here |

**Not verified:** any real form submission, backend Turnstile enforcement, email delivery, the Company Demo image optimizer.

## 3. Deployment configuration

All variables below exist in code (`.env.example`, `lib/`, `components/`). No others are required. `NEXT_PUBLIC_*` values are inlined at **build** time, so changing them needs a rebuild.

### A. Required for Company Demo

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_WPGRAPHQL_ENDPOINT` | CMS GraphQL URL. No default: unset means the CMS client fails closed and forms are disabled. Also drives the `next/image` host allowlist |
| `NEXT_PUBLIC_SITE_URL` | Public origin, no trailing slash. Used for canonical, hreflang, sitemap, robots. Must match the real domain |

**Must NOT be set on Demo/Production: `CMS_ISOLATED=1`.** `.env.example` sets it for tests; copying that file verbatim makes the CMS client refuse any non-loopback endpoint.

### B. Preview-only, do not copy to a submission-enabled environment

| Variable | Rule |
| --- | --- |
| `NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS=true` | Only the exact string `true` disables Contact, Vendor and Careers submit. Reads still work. **Keep it on Company Demo until PM and Backend explicitly approve submissions.** It is a client-side guard only. *Since `e91b478`: `true` on Demo, `false` on Production* |
| `ENABLE_HOME_VARIANT_PREVIEW=1` | Internal design review only. Leave unset on public hosts |
| `CMS_ISOLATED=1` | Tests/CI only (see above) |

### C. Turnstile (coordinated activation)

| Variable | Rule |
| --- | --- |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Public key, build-time. Unset = widget inert. Set = submit is blocked client-side without a token. The secret key lives only in the backend |

**Completed on Production with `e91b478` (section 4E).** Fail-closed activation sequence (from `docs/backend/turnstile-activation.md`), kept for reference:

1. Client/PM provides Turnstile site key and secret; approve the Demo domain in Cloudflare.
2. Frontend sets the site key and rebuilds. Backend enforcement still OFF (safe; tokens ignored). Submission guard still ON.
3. Verify the real widget in a browser on the target domain (EN/AR, 390px).
4. Backend sets the secret and enables enforcement. **Never before step 2 is deployed**, or every submission is rejected.
5. PM/Backend lift the submission guard (remove `NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS`, rebuild), then run authorized E2E per form.

Unconfirmed: Backend's exact token-rejection payload (frontend falls back to a generic error).

### D. Final public URL / canonical domain

- Set `NEXT_PUBLIC_SITE_URL` to the final origin and rebuild. Canonical/hreflang tags follow the request host; sitemap and robots use `SITE_URL`, so they must agree.
- Without it the code falls back to `https://${VERCEL_URL}`, then `https://infoline.om`. On a self-hosted Demo that silently yields `infoline.om`.
- The canonical domain is not yet decided (see matrix).
- **GoDaddy (2026-12-23):** `NEXT_PUBLIC_*` variables set for the app did not reach the build, so setting one and rebuilding is not enough there. Build-time values come from the deployment-only `.env.production` (section 4D). Production uses `https://infoline.om`.

## 4. Known issue: Company Demo image optimizer returns HTTP 400

Confirmed by the existing Demo. The Personal Preview renders the same CMS share image correctly through `next/image`. **Root cause is not established.** Differences that could explain it (hypotheses only):

- The Demo build is older than `4515da7` (last audited `a7bff33`; SHA unknown) and may lack the CMS image handling.
- The Demo was built with a different or missing `NEXT_PUBLIC_WPGRAPHQL_ENDPOINT`, so `remotePatterns` (derived from that value at build time) does not contain the CMS host.
- The image URL's host/port/protocol differs from the allowlisted entry.
- CMS media is not publicly reachable from the Demo server, or resolves to a private address (Next 16 blocks those).
- Self-hosted Node.js vs Vercel image optimizer behaviour.

**IT must check (read-only first):**

1. Actual build SHA behind `demo.infoline.om` (CI record, `.next/BUILD_ID`, build log).
2. `NEXT_PUBLIC_WPGRAPHQL_ENDPOINT` value present at **build** time.
3. Resulting `images.remotePatterns` in the build (host, port, protocol match the media URLs).
4. A sample CMS media URL fetched directly from the Demo server returns 200 and a public IP.
5. The 400 response body from `/_next/image?url=...`.

No deployment configuration was changed.

### 4A. Update (IMG-1 / IMG-2, 2026-12-22): GoDaddy edge rejects `?url=`, temporary fallback

The current failure is different from the 400 above. On GoDaddy (Demo and Production) any request with a lowercase `url` query parameter returns a plain-text `404 page not found` before it reaches Next.js (`/en?url=x` → 404, `/en?URL=x` → 200). The same build answers 200 locally and on Vercel. Root cause is on the hosting side (GoDaddy ticket open); no frontend regression was found.

The hypothesis about `NEXT_PUBLIC_WPGRAPHQL_ENDPOINT` is now confirmed as a separate requirement: `next start` re-reads `next.config.ts`, so the optimizer's CMS allowlist comes from the endpoint present at **runtime**. Without it the optimizer answers 400 `"url" parameter is not allowed`. Keep the endpoint set at build **and** runtime.

**Temporary fallback: `NEXT_IMAGE_UNOPTIMIZED=1` (build-time, GoDaddy only).**

- Exactly `1` sets `images.unoptimized`; `next/image` then emits the original URLs (`/assets/...`, `https://<cms>/wp-content/uploads/...`) and the page makes no `/_next/image` requests. Unset or any other value keeps the optimizer. The CMS allowlist and other image settings are unchanged.
- It is read when `next build` runs and baked into the bundles. Setting it only at runtime (for example as a GoDaddy Secret that is not exposed to the build) has **no effect**.
- Supported activation that does not depend on the dashboard: a file named `.env.production` that contains only `NEXT_IMAGE_UNOPTIMIZED=1`, at the root of the deployment repository. Next loads it automatically for `next build` and ignores it for `next dev`. It is not a secret. The repo's `.gitignore` ignores `.env*`, so it must be added with `git add -f .env.production`. Do not add it to the source repository, or Vercel would pick it up too.
- Verify the build: the build log shows `- Environments: .env.production` before `Running next.config.ts`. Verify the site: page source of `/en` has `src="/assets/...` and no `/_next/image?url=`.
- **Activated on GoDaddy Demo and Production with `0e5b9b9`:** see section 4B.
- CMS icons (`components/ui/cms-icon`): in this mode a cross-origin raster icon is drawn as a plain `<img>` instead of a CSS mask, because the CMS sends no CORS header (BE-12). The PNGs are already brand blue, so they look the same. The Government sector icon file is `#1c97d4` where the mask painted `#157aac`. SVG CMS icons would still need BE-12. Optimized mode is unchanged.
- About hero now uses `/assets/about/hero-muscat.webp`: 401 KB, same 2880×2027 cut-out with transparency, made from the original PNG (which is kept). The opaque `hero-muscat.jpg` is not equivalent, because it would cover the hero video.
- Other images are served at original size. `/en` on mobile is about 1.8 MB of images over the full page.
- Rollback: delete `.env.production` (or the variable) and rebuild. Optimization returns with no code change.

### 4B. Closure (IMG-5, 2026-12-22): deployed to Demo and Production

**Status: `IMAGE_RECOVERY_CLOSED_WITH_DOCUMENTED_FOLLOW_UPS`.** The image failure is mitigated on both GoDaddy environments. It is not fixed at the root, which is the GoDaddy edge (ticket open).

**Deployment record**

| Item | Value |
| --- | --- |
| Source commit | `0e5b9b910da9be81ed194ea0dc54fe2d27fe22ce` (`fix(images): add GoDaddy fallback and preserve image delivery`), branch `feature/home-2-redesign` |
| Environments | Demo `https://demo.infoline.om`, Production `https://infoline.om` |
| Method | Manual ZIP upload through the GoDaddy dashboard, by the operator (IT). Not a Git push; the GitHub integration was disconnected for this |
| Artifact | `infoline-godaddy-0e5b9b9.zip`, 64,902,077 bytes, SHA-256 `485362d88879a723402784b3a4971c2e35d9ebf4eb64e0434f85363c4ccb0eba`, ZIP comment = source SHA. Made with `git archive` from the commit; sources and `package.json` at the root |
| Deployment-only file | `.env.production` = `NEXT_IMAGE_UNOPTIMIZED=1` (25 bytes), only in the ZIP. It is not in the source repository, so Vercel and local builds keep the optimizer |
| Left out of the ZIP | `docs/`, `tests/`, Playwright and Vitest configs, `.claude/`, `.freebuff/`, `.github/`, `.husky/`, `.env.example`, `AGENTS.md`, `BACKEND_INTEGRATION_TODO.md`, and everything untracked |
| GoDaddy result | Preview and Published deployments successful on both environments; Published infrastructure and site status OK (operator) |

**Acceptance evidence.** Three kinds of evidence are kept apart here.

*O: operator-confirmed (manual, on GoDaddy, reported by IT; not re-run by Frontend):*

| Check | Demo | Production |
| --- | --- | --- |
| Preview and Published deployments succeed | PASS | PASS |
| Image optimizer request count (`/_next/image`) | 0 | 0 |
| Local and CMS images visible | PASS | PASS |
| Arabic CMS icons visible | PASS | PASS |
| About hero transparency over the background video | PASS | PASS |
| EN/AR, RTL, mobile, navigation, language switching | PASS | PASS |
| Contact form submissions still disabled | PASS | PASS |
| GoDaddy Published infrastructure and site status | OK | OK |

*A: independently executed, automated (Frontend; read-only HTTP GETs against the live sites on 2026-12-22, no browser, no submissions):*

| Check | Demo | Production |
| --- | --- | --- |
| `/en`, `/ar`, `/en/about`, `/ar/solutions` status | 200 ×4 | 200 ×4 |
| `/_next/image` occurrences in those four pages' HTML | 0 | 0 |
| `/ar/solutions`: direct `https://cms.infoline.om/wp-content/uploads/...` image `src` attributes | 4 | 4 |
| `/en/about` references `hero-muscat.webp` | yes | yes |
| `/assets/about/hero-muscat.webp` | 200, `image/webp`, 410,556 bytes | same |
| `/en?url=x` (edge rule still present) | 404 | 404 |

These checks read HTML only. They do not show that images are drawn, that icons are coloured correctly, or how the layout looks; for those, rely on the operator checks above.

*L: pre-deployment, local (Frontend, on `0e5b9b9` and on the ZIP):*

- `npm run validate` on the commit: lint 0 errors, typecheck passes, 1780/1780 unit tests.
- ZIP: `unzip -t` clean (453 files); no secrets, `.git`, `node_modules`, `.next` or screenshots in it.
- Built from the extracted ZIP: `npm ci` and `npm run build` succeed, the log shows `- Environments: .env.production`, and the built config has `unoptimized: true`.
- `next start` from that build: the four pages above return 200 with 0 optimizer URLs.
- E2E (Playwright) was **not** re-run against Demo or Production.

**Rollback**

- *Back to optimized images on GoDaddy* (only once GoDaddy stops blocking `?url=`; otherwise images break again): build the same commit without `.env.production`, upload it through the same ZIP flow, then check the page source for `/_next/image?url=` and that those requests return 200.
- *Back to the previous release:* re-deploy the previous GoDaddy deployment from the dashboard. Its source SHA was not recorded; `a7bff33` is the best candidate for the Demo, unconfirmed. Images will fail again on that release, because it has no fallback.
- No code change is needed for either. The source repository and Vercel are not affected by either rollback.

**Follow-ups (open)**

| # | Item | Owner | Note |
| --- | --- | --- | --- |
| 1 | GoDaddy support ticket: edge returns 404 for any lowercase `url` query parameter | IT / GoDaddy | Still reproducible (`/en?url=x` → 404 on both hosts). When it is fixed, plan the rollback above to restore optimization |
| 2 | Image optimization disabled on GoDaddy | Frontend / IT | Temporary; GoDaddy only. Images are served at original size (about 1.8 MB for `/en` on mobile). Vercel and the source repository still optimize |
| 3 | GoDaddy GitHub integration disconnected | IT | Restore separately. Before relying on it again, confirm which branch Demo and Production build from, whether a push auto-deploys, and that the deployed tree contains `.env.production` (deployment repository only, `git add -f`). Otherwise the next Git deploy silently brings back broken images |
| 4 | CMS CORS (BE-12) | Backend | Pending. Not needed for the current PNG icons, which render as `<img>` in fallback mode. Needed before any SVG CMS icon is used, and for optimized-mode masks |
| 5 | Dashboard redirect warning | IT | Non-blocking; investigate separately |
| 6 | Government sector icon colour (`#1c97d4` vs brand `#157aac`) | Content / Backend | Cosmetic; re-export the PNG or fix with BE-12 |

### 4C. Demo release `0a7e85e` (DR-5, 2026-12-22)

**Status: `DEMO_RELEASE_DEPLOYED_AND_ACCEPTED`.** Demo now runs `0a7e85ec7d43c6556a31f64e2d588ee327a79782` (Next.js 16.5.3, Node.js 22.24.0) from `infoline-godaddy-0a7e85e.zip`. At the time of this Demo release Production had not been changed; it was upgraded afterwards (section 4D). The image fallback from section 4B remains in use.

Identity, evidence (operator-confirmed and automated kept apart), follow-ups, limitations and rollback are in [`demo-release-closure-0a7e85e.md`](demo-release-closure-0a7e85e.md).

### 4D. Production release `0a7e85e` (PR-5, 2026-12-23)

**Status: `PRODUCTION_RELEASE_DEPLOYED_AND_ACCEPTED`.** Production runs `0a7e85e` (Next.js 16.5.3) from `infoline-godaddy-0a7e85e-production.zip`, which replaced a first publish whose sitemap pointed to a GoDaddy Preview host. Form submissions stay disabled, now by the build-time flag.

Its `.env.production` is **Production only**:

```dotenv
NEXT_IMAGE_UNOPTIMIZED=1
NEXT_PUBLIC_SITE_URL=https://infoline.om
NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS=true
```

Chronology, evidence, recovery and follow-ups are in [`production-release-closure-0a7e85e.md`](production-release-closure-0a7e85e.md). This release was replaced by `e91b478` (section 4E).

### 4E. Combined release `e91b478` (FE-8, 2026-12-23)

**Status: `PRODUCTION_FORMS_AND_TURNSTILE_ACCEPTED_EMAIL_DELIVERY_PENDING_IT`.** Demo and Production both run `e91b478`, from separate packages that are not interchangeable.

- **Added:** CMS-driven Leadership groups and visibility, the corrected head office address in both languages, and live Service, Project and Vendor forms on Production.
- **Turnstile:** backend enforcement and Strict Mode are active on Production. Backend confirmed one stored entry per form (10454, 10455, 10456).
- **Email:** not configured or tested. Manual CMS monitoring is required; the owner and backup are not assigned yet.

Checksums, evidence by source, monitoring, credential rules, rollback and follow-ups are in [`release-closure-e91b478.md`](release-closure-e91b478.md). This release was replaced by `2572844` (section 4F).

### 4F. Visual updates release `2572844` (VIS-8, 2026-12-26)

**Status: `DEMO_AND_PRODUCTION_DEPLOYED_AND_ACCEPTED`.** Demo and Production both run `2572844`, from separate packages that are not interchangeable. It brings new Leadership portraits, engagement card photos and "Why Trust Infoline" photos. Forms, Turnstile and email status are unchanged from section 4E.

Checksums, evidence, rollback and follow-ups are in [`release-closure-2572844.md`](release-closure-2572844.md). This release was replaced by `1021848` (section 4G).

### 4G. Consolidated release `1021848` (CR-07, 2026-12-27)

**Status: `CR_07_RELEASE_VERIFIED_WITH_OPEN_DEPENDENCIES`.** Demo and Production both run `1021848` (confirmed by the project owner), from separate packages that are not interchangeable. It brings the approved Home copy and comparison alignment, the Case Studies hero photo, the full bilingual Managed Branch page and the CMS button link fix. Forms, Turnstile and email status are unchanged from section 4E.

Checksums, evidence, rollback and open dependencies are in [`release-closure-1021848.md`](release-closure-1021848.md).

## 5. Owner / action matrix

| Item | Owner | Action | Depends on |
| --- | --- | --- | --- |
| Turnstile keys + domain approval | PM / Client | Done: separate Demo and Production widgets (section 4E) | - |
| Backend Turnstile verification | Backend | Done on Production: enforcement and Strict Mode active (section 4E) | - |
| Email authorization + delivery checks | Infoline IT | **Pending.** Configure delivery and recipients, then confirm one authorized test per form | - |
| Manual inquiry monitoring | PM / Infoline | **Assignment pending.** Name an owner and a backup to check the CMS until email works (closure section 6) | - |
| Arabic legal content | Client | Approve AR text | - |
| Careers destinations (4 Apply + Talent Network) | Client | Supply URLs/flow | - |
| About Scale & Credentials, Board content | Client | Supply content | - |
| Company Profile PDF | Client | Supply file | - |
| CMS Blog / WPML launch decision | PM | Decide if in launch scope | Backend WPML state |
| Canonical domain | PM / IT | Decide and configure DNS | - |
| GoDaddy image handling | IT | Done: `0e5b9b9` deployed with the fallback (section 4B). Track the GoDaddy ticket | GoDaddy support |
| GoDaddy GitHub integration | IT | Reconnect separately; check branch, auto-deploy and `.env.production` first (section 4B) | IT decision |
| Demo and Production deploy | IT | Done: `1021848` deployed and verified live (section 4G) | - |
| Production security upgrade | IT | Done: `0a7e85e` published (section 4D) | - |
| Demo deployment file | Frontend / IT | Done with `e91b478` (section 4E) | - |
| Final form E2E authorization | PM + Backend | Done: PM approved activation with email deferred; three live submissions accepted (section 4E) | - |
| Env var correctness, final E2E run, fixes | Frontend | Support IT; re-run validation on release SHA | - |

## 6. Minimum Demo rollout sequence (review readiness)

1. PM approves scope = `4515da7`.
2. IT builds that SHA with `NEXT_PUBLIC_WPGRAPHQL_ENDPOINT`, `NEXT_PUBLIC_SITE_URL`, **`NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS=true`**; no `CMS_ISOLATED`; no Turnstile key yet.
3. IT records the deployed SHA (header, `/version` or CI record).
4. Smoke check: EN/AR pages, legal pages, site settings, share image through `/_next/image` returns 200, sitemap and robots on the Demo origin.
5. PM reviews. Forms are visibly present but non-submitting.

## 7. Go-Live gates

Demo is **review-ready** after gates 1-5 with submissions disabled. **Production launch** needs all ten. *Status at `e91b478`: gate 6 is met; gate 7 is met for storage, with email delivery deferred by the PM.*

| # | Gate | Pass condition |
| --- | --- | --- |
| 1 | Release scope | PM approves SHA and scope list |
| 2 | Deployment SHA | Deployed SHA equals approved SHA, evidenced |
| 3 | Environment | Section 3A set, `CMS_ISOLATED` unset, no Preview-only vars outside the guard |
| 4 | CMS reads | Site Settings, legal, SEO data load from the real CMS on the target host |
| 5 | Submission safety | Guard ON until gate 7 is authorized; Careers stays disabled |
| 6 | Turnstile | Section 3C steps 1-4 done in order |
| 7 | Form E2E | Authorized real submission per form (Contact, Service/Project, Vendor); entry stored; email delivery result recorded |
| 8 | Content | Arabic legal, About Scale/Board, Company Profile PDF, Careers destinations approved or consciously deferred |
| 9 | SEO + images | Canonical domain set; canonical/sitemap/robots correct; CMS images return 200 via optimizer |
| 10 | Final approval | PM and Client sign-off |

## 8. Unresolved items

- GoDaddy image recovery is closed with follow-ups (section 4B). Demo and Production now run `1021848` (section 4G).
- Open items from the `0a7e85e` release are listed in [`demo-release-closure-0a7e85e.md`](demo-release-closure-0a7e85e.md).
- Still open from `0e5b9b9`: the GoDaddy ticket, optimization off on GoDaddy, the disconnected GitHub integration, BE-12 CORS, and the dashboard redirect warning.
- Production release follow-ups are listed in [`production-release-closure-0a7e85e.md`](production-release-closure-0a7e85e.md), section 10.
- Canonical domain: Production publishes `https://infoline.om`; formal PM / IT sign-off is not recorded.
- Current open items are listed in [`release-closure-1021848.md`](release-closure-1021848.md), section 5, and [`release-closure-e91b478.md`](release-closure-e91b478.md), section 9.
- Email delivery is pending Infoline IT and has not been verified for any form. The monitoring owner and backup are not assigned.
- The live backend's rejection of a bad Turnstile token has not been observed by Frontend.
- Arabic legal approval, Careers destinations, About Scale/Board, Company Profile PDF pending.
- CMS Blog/WPML launch decision pending.
- Unit/E2E counts to be re-run on the release SHA.
