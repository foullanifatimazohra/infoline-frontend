# Demo Release Closure: `0a7e85e`

**Verdict: `DEMO_RELEASE_DEPLOYED_AND_ACCEPTED`** (closed 2026-12-22, DR-5)

> **Replaced on 2026-12-23 by `e91b478`.** See [the combined closure](release-closure-e91b478.md). This page is kept as history.

This closes the release on the company GoDaddy **Demo** only. Production was not part of it.

## Release identity

| Item | Value |
| --- | --- |
| Branch | `feature/home-2-redesign` |
| Deployed commit | `0a7e85ec7d43c6556a31f64e2d588ee327a79782` |
| Next.js / Node.js | 16.5.3 / 22.24.0 |
| Environment | `https://demo.infoline.om` |
| Artifact | `infoline-godaddy-0a7e85e.zip`, 65,242,531 bytes |
| SHA-256 | `67d832728a4876be1016305bd044d6717352990369610b7eed6d15aeebfbf8b3` |
| Method | Manual ZIP upload through the GoDaddy dashboard by the operator |
| Deployment-only file | `.env.production` = `NEXT_IMAGE_UNOPTIMIZED=1`, only in the ZIP |

Changes since the previous Demo release (`0e5b9b9`): official localized header logos, the Arabic heading clipping fix, the Leadership layout with role grouping and biography dialog, and the Next.js security upgrade.

## Evidence

The three kinds of evidence are kept apart. **Only O covers the published release as a whole.**

### O: operator-confirmed on GoDaddy (manual; not re-run by Frontend)

- ZIP upload, Preview build and startup: successful. Preview acceptance: passed.
- Publish to Live: successful. Published infrastructure and site status: OK.
- Published logs confirm Next.js 16.5.3; startup completed in 276 ms.
- Zero `/_next/image` requests; local and CMS images load.
- All final acceptance checks passed, **except live biography content**, which could not be checked because none is available (follow-up 1).

### A: independently executed against the live Demo (read-only HTTP GETs, 2026-12-22 23:01 UTC; no browser, no submissions)

| Page | Status | `/_next/image` in HTML | Header logo files | Leadership portraits |
| --- | --- | --- | --- | --- |
| `/en` | 200 | 0 | English, both variants | not applicable |
| `/ar` | 200 | 0 | Arabic, both variants | not applicable |
| `/en/about` | 200 | 0 | English, both variants | 10 |
| `/ar/about` | 200 | 0 | Arabic, both variants | 0 |
| `/en/contact` | 200 | 0 | English, both variants | not applicable |

These read HTML only. They do not show the deployed commit or Next.js version, how pages look, or whether forms submit.

### L: automated, before deployment (Frontend)

| Check | Result | Ran on |
| --- | --- | --- |
| Lint, typecheck | 0 errors, 7 warnings | Source with the upgraded dependencies |
| Unit tests (Vitest) | 1867 passed | Same |
| E2E (Playwright, CMS stub) | 915 passed, 11 skipped | Same |
| Fresh build from the extracted ZIP | Passed; `images.unoptimized: true` | The deployed artifact, on Windows |
| Smoke: 8 routes EN/AR, logos, CMS images, form guard | Passed, with `VERCEL_ENV` unset and `preview` | Same |
| Personal Vercel Preview smoke | Passed (native image optimization) | `0a7e85e` |

E2E was not run against the live Demo.

## Follow-ups

| # | Item | Status / owner | Note |
| --- | --- | --- | --- |
| 1 | Leadership biography content | `CONTENT_PENDING`; Content Team, then Frontend | No biography text is live, so the biography dialog cannot be opened on Demo. Verify it (EN and AR) after approved CMS content is published |
| 2 | Leadership publication approval | Open; PM / Client | See the policy note below |
| 3 | Invalid CMS CTA destinations | Content Team | `/solutions/technology-enterprise-solutions/`, `/solutions/people-finance-outsourcing/`, `/solutions/customer-experience-bpo/` are not pages on this site. The app hides those buttons and logs a warning. Operator: present before and after this deployment |
| 4 | GoDaddy edge rejects `?url=` | Open; IT / GoDaddy | Mitigated by `NEXT_IMAGE_UNOPTIMIZED=1`; the hosting-side root cause is not fixed. See handoff sections 4A and 4B |
| 5 | Dashboard redirect warning | IT | Non-blocking |
| 6 | Production security upgrade | Needs separate authorization | Production was not changed and, per its last deployment record, still runs Next.js 16.3.1. It needs the security upgrade |
| 7 | Residual dependency advisories | Frontend | `source-map-js` (high), used by Next's CSS tooling; and 16 development-tool advisories (2 critical, 4 high, 10 moderate) in the ESLint, Vitest/Vite and jsdom trees. Counts as of 2026-12-22. `npm audit` can lag, so also check the Next.js repository's security advisories before each release |

### Leadership policy note

`lib/preview-content.ts` states that the preview Leadership people (and the Home Hero figures behind the same gate) were shown for design review at the owner's request and **have not been approved for publication**. The gate opens only where the deployment identifies itself as `preview` or `development`, or in a non-production local build.

The public Demo shows the English preview list. From that behavior, Frontend infers that Demo runs with `VERCEL_ENV=preview`; the dashboard value was not inspected. **No independent Management or HR approval of this content is on record.** Demo acceptance is not publication approval.

## Limitations

- **Browsers:** automated checks used Chromium, plus Chrome for the Vercel Preview. No Firefox, Safari or physical-device run by Frontend. The operator's browsers and devices were not recorded.
- **Platform:** Frontend built and tested the artifact on Windows only. Linux or GoDaddy-specific behavior rests on the operator's results.
- **Forms:** no real submission or email delivery was tested; submissions are intended to stay disabled.
- **CMS:** end-to-end scenarios use a stub CMS. Live CMS checks were reads only.

## Rollback

- **Not rehearsed**, and no rollback evidence was collected for this release.
- Available option: re-deploy the previous GoDaddy deployment from the dashboard, or upload `infoline-godaddy-0e5b9b9.zip` (SHA-256 `485362d88879a723402784b3a4971c2e35d9ebf4eb64e0434f85363c4ccb0eba`).
- Either returns Demo to Next.js 16.3.1, **restoring the known vulnerabilities**, and the old logo. Prefer fixing forward.
- The interim artifact `infoline-godaddy-499b33c.zip` was never deployed and is superseded. Do not upload it.

## Change control

No source code, dependency, CMS, GoDaddy setting or deployed environment was changed for this closure. It is documentation only.
