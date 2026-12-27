# Visual Updates Release Closure: `2572844` (Demo and Production)

**Verdict: `DEMO_AND_PRODUCTION_DEPLOYED_AND_ACCEPTED`** (documented 2026-12-26, VIS-8)

> **Replaced on Demo and Production by `1021848`** (documented 2026-12-27). See [the current closure](release-closure-1021848.md). These packages are now the rollback.

## 1. Release identity

| Item | Demo | Production |
| --- | --- | --- |
| Address | `https://demo.infoline.om` | `https://infoline.om` |
| Source commit | `25728444d8caf1b555a541ae39ab7bca74da9c73` | same |
| Artifact | `infoline-godaddy-2572844-demo.zip` | `infoline-godaddy-2572844-production.zip` |
| Size | 65,696,507 bytes | 65,696,504 bytes |
| SHA-256 | `936e66f4f0cae15647b33dcabc5c8112b72daa74c9180df4ae0228eba748449d` | `b3978eb9f1843bc8952c7431000ea4b98fa8e27a4cfe159c75c47680370ea761` |
| Form submissions | Disabled | Enabled: Service, Project, Vendor |

Branch `feature/home-2-redesign`, Next.js 16.5.3. The packages differ only in `.env.production` and **are not interchangeable**. The environment values are the same as in [`e91b478`](release-closure-e91b478.md), section 1.

## 2. What changed since `e91b478`

- **Leadership (`b40185d`):** transparent cut-out portraits from the CMS.
- **Home, "Three ways to engage" (`b40185d`):** full-card Clients, Vendors and Partners photos.
- **Home, "Why Trust Infoline" (`2572844`):** four new photos, with matching English and Arabic alt text.

The blue dot and line in "Why Trust Infoline" stay by explicit Project Manager decision, although the designer's sheet asked to remove them. Animations, responsive behavior, RTL and biography dialogs are preserved. `b40185d` was deployed to Demo only, so Production moved from `e91b478` straight to `2572844`.

## 3. Acceptance evidence

### 3.1 Confirmed by the project owner

- `2572844` was deployed successfully to Demo and Production.
- Final manual acceptance passed on both sites. Publish times were not supplied.
- The Backend Team rotated and replaced the Production Turnstile secret. **Frontend did not independently verify that the old secret is invalid or how the new one is stored.**

### 3.2 Automated, local, before deployment (2026-12-26)

- Lint, type check and 1,870 unit tests passed on the commit. 146 Home and motion E2E tests passed on the same changes before they were committed.
- Each ZIP was extracted, installed and built on its own. All 464 source files match the commit, and pattern and filename checks found no credentials or test data.
- 43 of 43 smoke checks passed per package (Chromium, EN and AR, read-only against the live CMS): the four "Why Trust" photos in order with the scroll animation at 1440 and 390 px, the three engagement cards, 11 of 11 Leadership portraits, the submit button state, `robots.txt` and sitemap addresses, and no `/_next/image` requests.

### 3.3 Not performed

- **No real form submission and no full live Turnstile challenge was performed during this visual release acceptance.** The last live submissions on record are those of `e91b478` (its section 5.1), which predate the owner's report of the secret rotation.
- Frontend ran no automated checks against the two live sites after this deployment.

## 4. Rollback

**Not rehearsed.** Upload the package for the same environment, Preview, then Publish.

| Site | Package | SHA-256 |
| --- | --- | --- |
| Demo | `infoline-godaddy-b40185d-demo.zip` | `f1cd2931dd841519bdbacd78f1a3f73d49aea0ae060542b01a38d0145e84c946` |
| Production | `infoline-godaddy-e91b478-production.zip` (forms also on) | `166484518f5bdbda8471a585f022891ac06852c8babaa3676513b78a4968a90a` |

Both checksums were recomputed on 2026-12-26. To turn the Production forms off, rebuild from `2572844` with `NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS=true`. The other rollback rules in the `e91b478` closure, section 8, still apply.

## 5. Remaining follow-ups

| # | Item | Owner |
| --- | --- | --- |
| 1 | Email delivery for Service, Project and Vendor is pending. Until one authorized test per form is received, check the CMS for new entries by hand | Infoline IT |
| 2 | Name the monitoring owner and backup; none is on record | PM / Infoline |
| 3 | Confirm that WordPress, mail and hosting logs do not record tokens, passwords or authorization headers, and that debug logging is off | Backend / Hosting |
| 4 | Confirm server-side secret storage, active rate limiting and rejection of invalid Turnstile tokens | Backend |
| 5 | Correct three CMS button links to pages that do not exist (the site hides those buttons): `/solutions/technology-enterprise-solutions/`, `/solutions/people-finance-outsourcing/`, `/solutions/customer-experience-bpo/` | Content Team |

Other open items carry over from the [`e91b478` closure](release-closure-e91b478.md), section 9.

## 6. Change control

This closure is documentation only. No application code, dependency, CMS content, hosting or Cloudflare setting, package or deployment was changed.
