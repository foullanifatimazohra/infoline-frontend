# Production Release Closure: `0a7e85e`

**Verdict: `PRODUCTION_RELEASE_DEPLOYED_AND_ACCEPTED`** (documented 2026-12-23, PR-5)

> **Replaced on 2026-12-23 by `e91b478`, which enables the Service, Project and Vendor forms.** See [the combined closure](release-closure-e91b478.md) for the current state and rollback. This page is kept as history; the follow-ups in section 10 that it does not close stay open.

## 1. Release identity

| Item | Value |
| --- | --- |
| Repository / branch | `foullanifatimazohra/infoline-frontend`, `feature/home-2-redesign` |
| Source commit | `0a7e85ec7d43c6556a31f64e2d588ee327a79782` |
| Environment | `https://infoline.om` |
| Next.js | 16.5.3 |
| Node.js | 22 (major version observed on GoDaddy) |
| Final artifact | `infoline-godaddy-0a7e85e-production.zip`, 65,242,601 bytes |
| SHA-256 | `943a89977863571be36b58357843b4d25414c47eeac49f143519b6305f66f4ed` |
| Method | Manual ZIP upload through the GoDaddy dashboard by the operator: Preview, then Publish to Live |

## 2. Chronology

| When (UTC) | Event |
| --- | --- |
| 2026-12-22 | `0a7e85e` deployed to Demo and accepted ([Demo closure](demo-release-closure-0a7e85e.md)) |
| 2026-12-22, between 23:02 and 23:45 | First Production publish of `0a7e85e` (window taken from Frontend's live reads: previous release at 23:02, new one at 23:45) |
| 2026-12-22 | PR4-SEO-001: Production sitemap found pointing to a GoDaddy Preview host; investigated read-only |
| 2026-12-23 | Production-only corrective package prepared and validated locally (PR4-SEO-001B) |
| 2026-12-23 | Corrective package accepted on Preview, published, and verified live |

Production previously ran the `0e5b9b9` release.

## 3. Security upgrade

Next.js went from **16.3.1 to 16.5.3** (`eslint-config-next` likewise; `sharp` moved to 0.35.6 with it). Only `package.json` and `package-lock.json` changed.

On 2026-12-22 no advisory published in the Next.js repository affected 16.5.3; on 2026-12-23 none had been published since 2026-12-17. `npm audit` and GitHub's global database lagged behind the repository by at least a week, so check the repository's advisories before each release.

## 4. Initial deployment findings (PR4-SEO-001)

- All 26 sitemap locations and their language links used an internal GoDaddy Preview host. Canonical tags and `robots.txt` were correct.
- The form-disable value had not reached the browser build. Submit buttons were disabled, but not by the intended flag.
- Two CMS test entries are listed in the sitemap (section 10).

## 5. GoDaddy build-time and runtime variables

**Observed behavior:** `NEXT_PUBLIC_*` variables configured for the app were not available to the GoDaddy build, but were present at runtime. GoDaddy Published reuses the Preview build output. This is inferred from the built output; the dashboard and build environment were not inspected by Frontend, and what placed the Preview address in the Production runtime value was not established.

Why it matters:

| Output | When the value is read | If the variable is missing at build |
| --- | --- | --- |
| `robots.txt` | Once, at build | Falls back to `https://infoline.om` |
| `sitemap.xml` | On each request | Follows the runtime value |
| Canonical tags | On each request, from the request host | Unaffected |
| Browser code (CMS endpoint, form guard, Turnstile key) | At build only | Value is absent in the browser |

For any GoDaddy release, a `NEXT_PUBLIC_*` value that must be fixed at build time has to come from the deployment file in section 7.

## 6. Corrective package

Built from a clean archive of the same commit with the same procedure and exclusions as the accepted `infoline-godaddy-0a7e85e.zip`. **The only entry that differs is `.env.production`.** No source change was needed.

## 7. Deployment-only environment configuration

`.env.production`, at the ZIP root, exactly:

```dotenv
NEXT_IMAGE_UNOPTIMIZED=1
NEXT_PUBLIC_SITE_URL=https://infoline.om
NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS=true
```

- **Production only.** Uploading this package to Demo would point Demo's sitemap at Production.
- Keep it out of the source repository; it holds no secrets.
- A variable set in the hosting build environment, or a `.env.local` or `.env.production.local` file, overrides these lines.
- The CMS endpoint is deliberately **not** in the file. It stays a runtime setting.

## 8. Acceptance evidence

The categories are kept apart.

### 8.1 Local, before deployment (Frontend, on Windows)

- ZIP integrity passed; 458 files matching the commit (line endings aside) plus `.env.production`.
- Build from the ZIP with no public variables in the shell: passed, log shows `.env.production`.
- With a deliberately wrong runtime site address: sitemap (26 locations, 52 language links) and `robots.txt` used `https://infoline.om`.
- 16 EN/AR routes returned 200; no `/_next/image`; 21 of 21 CMS images loaded; no preview Leadership people.
- Form guard against a local CMS stub: disabled with the flag line, enabled without it. No submission was made.
- Lint, typecheck, unit (1867) and E2E (915 passed, 11 skipped) results belong to the `0a7e85e` source validation and were not re-run for this package.

### 8.2 Operator-confirmed on GoDaddy (not re-run by Frontend)

- Corrective Preview build successful; all 12 Preview acceptance checks passed.
- Publish to Live succeeded; published infrastructure and site status OK.
- Next.js 16.5.3 started in 419 ms.
- No unrelated hosting configuration changes were required.

### 8.3 Independent live browser verification (as reported for PR-5)

- 26 of 26 sitemap locations and 52 of 52 language links use `https://infoline.om`; zero incorrect origins.
- `robots.txt` references the Production sitemap.
- Seven representative EN/AR routes rendered; canonical URLs and localized logo references correct on all seven; no optimizer image references in their DOM.
- Contact submit buttons disabled in EN and AR; no preview Leadership section.

### 8.4 Frontend read-only checks of the live site (2026-12-23 08:41 UTC, GET only)

- Sitemap locations and `robots.txt` use `https://infoline.om`.
- **Form guard in the deployed browser code: confirmed effective, for inquiry forms only.** The inquiry submit path in the scripts inspected is compiled to refuse every submission, and no runtime read of the flag remains.
- This is static inspection: nothing was clicked or submitted. **The job-application path and any other form path were not verified this way.**

## 9. Recovery

- **Artifact:** `infoline-godaddy-0a7e85e.zip`, 65,242,531 bytes, SHA-256 `67d832728a4876be1016305bd044d6717352990369610b7eed6d15aeebfbf8b3`.
- Keeps the same source and the Next.js 16.5.3 security patches.
- **Brings back the two defects:** the sitemap follows the runtime value (last seen as a Preview host), and the form guard is no longer explicit.
- Use it only if the corrective package itself causes a fault; then correct forward.
- Do not go back to `0e5b9b9` or older: those run Next.js 16.3.1.
- **Recovery was not rehearsed.**

## 10. Known limitations and follow-ups

| # | Item | Owner | Note |
| --- | --- | --- | --- |
| 1 | Demo `robots.txt` origin mismatch | Frontend / IT | Demo's `robots.txt` points to the Production sitemap. Needs a Demo deployment file with the Demo origin |
| 2 | Demo deployment configuration | Frontend / IT | Align Demo's deployment file with Production, including the form guard, at the next Demo release |
| 3 | GoDaddy image optimization | IT / GoDaddy | Edge rejects `?url=`; mitigated by `NEXT_IMAGE_UNOPTIMIZED=1`. Root cause open (handoff 4A, 4B) |
| 4 | Leadership publication approval and biography content | PM / Client; Content Team | `CONTENT_PENDING`. No independent Management or HR approval is on record. Verify the biography dialog once approved content is published |
| 5 | Preview-content asset exposure and indexing policy | PM / Frontend | Review which unapproved preview content and assets should be published or indexed |
| 6 | Invalid CMS CTA destinations | Content Team | `/solutions/technology-enterprise-solutions/`, `/solutions/people-finance-outsourcing/`, `/solutions/customer-experience-bpo/`; the app hides those buttons |
| 7 | CMS test entries in the sitemap | Content Team, then Frontend | `/en/insights/event-no-end-date-edge-case` (indexable) and `/en/insights/minimal-article-edge-case` (`noindex`, yet listed). Unpublish them; separately, the sitemap should not list `noindex` pages |
| 8 | Form activation and Turnstile | PM / Backend / Frontend | Activation needs the CMS endpoint and Turnstile key **at build time** and removal of the flag, following handoff section 3C so backend enforcement comes last. No real submission or email delivery has been verified |
| 9 | Residual dependency advisories | Frontend | Advisories remain outside this release, mostly in development tools. Review with `npm audit` and handle separately |
| 10 | GoDaddy dashboard redirect warning | IT | Non-blocking |
| 11 | GoDaddy GitHub integration disconnected | IT | Before reconnecting, confirm the branch, auto-deploy behavior and that the deployed tree carries the correct `.env.production` |
| 12 | Search Console | SEO / PM | If the sitemap was submitted while it was wrong, resubmit it. Whether it was is not recorded |

**Coverage limits:** Frontend's automated checks used Chromium only, with no Firefox, Safari or physical-device run. The package was built and tested locally on Windows only.

## 11. Final verdict

**`PRODUCTION_RELEASE_DEPLOYED_AND_ACCEPTED`.** Production runs `0a7e85e` on Next.js 16.5.3 from the corrective package, with the sitemap origin fixed and the form guard explicit. Form submissions remain disabled. The items in section 10 stay open and none was accepted as resolved by this release.
