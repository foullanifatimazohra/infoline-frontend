# Combined Release Closure: `e91b478` (Demo and Production)

**Verdict: `PRODUCTION_FORMS_AND_TURNSTILE_ACCEPTED_EMAIL_DELIVERY_PENDING_IT`** (documented 2026-12-23, FE-8)

> **Replaced on Demo and Production by `2572844`** (2026-12-26). See [the current closure](release-closure-2572844.md). The forms, Turnstile and email sections below still apply.

Service, Project and Vendor forms are live on Production, protected by Turnstile. **No email is sent for new inquiries yet: they exist only in the CMS and must be checked by hand (section 6).** Careers applications stay off.

## 1. Release identity

| Item | Demo | Production |
| --- | --- | --- |
| Address | `https://demo.infoline.om` | `https://infoline.om` |
| Source commit | `e91b478dddb999e3e8de1f4be526ba79afbb3eb2` | same |
| Artifact | `infoline-godaddy-e91b478-demo.zip` | `infoline-godaddy-e91b478-production.zip` |
| Size | 65,242,796 bytes | 65,242,793 bytes |
| SHA-256 | `102d2e4a0098e5199da444dcd57200f2726d1b34c026d93fdc5b80943c6a934a` | `166484518f5bdbda8471a585f022891ac06852c8babaa3676513b78a4968a90a` |
| Form submissions | Disabled | Enabled: Service, Project, Vendor |

Branch `feature/home-2-redesign`, Next.js 16.5.3. Deployment is a manual ZIP upload through the GoDaddy dashboard by the operator. Both checksums were recomputed from the stored artifacts for this closure. The exact publish times were not supplied; both sites served this release at 2026-12-23 20:26 UTC.

The two packages differ only in `.env.production`. **They are not interchangeable:** the Demo file on Production would turn the forms off and point the sitemap at Demo, and the Production file on Demo would turn real submissions on there.

| `.env.production` | Demo | Production |
| --- | --- | --- |
| `NEXT_IMAGE_UNOPTIMIZED` | `1` | `1` |
| `NEXT_PUBLIC_SITE_URL` | `https://demo.infoline.om` | `https://infoline.om` |
| `NEXT_PUBLIC_WPGRAPHQL_ENDPOINT` | `https://cms.infoline.om/graphql` | same |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Demo widget's public key | Production widget's public key |
| `NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS` | `true` | `false` |

These values are fixed at build time. A variable set in the hosting build environment overrides the file.

## 2. What changed since `0a7e85e`

- **Leadership from the CMS (`b3ce3ef`):** the About page reads each member's group (`board`, `ceo`, `executive`) and the `hideSection` switch, separately for English and Arabic. The CMS holds 11 members per language: 5 board, 1 CEO, 5 executives. No preview list is shown on either site.
- **Head office address (`e91b478`):** corrected in English and Arabic. The floor and unit details were removed.
- **Forms and Turnstile:** no source change. Activation is build configuration only.

## 3. Turnstile

- Demo and Production use separate widgets. Only the public site keys are in the packages and the browser.
- Production backend enforcement and Strict Mode are **active** (confirmed to Frontend, not visible from outside).
- The frontend blocks a submission without a token and requests a new token after each attempt. Backend enforcement is the actual protection.

## 4. Approval

The Project Manager explicitly approved Production activation with email delivery deferred.

## 5. Acceptance evidence

The sources are kept apart. **Storage and token verification rest on backend confirmation; Frontend did not verify them independently.**

### 5.1 Backend-confirmed (live Production, reported to Frontend)

| Form | CMS entry | Turnstile | Stored |
| --- | --- | --- | --- |
| Service Inquiry | 10454 | Passed | Exactly once |
| Project Inquiry | 10455 | Passed | Exactly once |
| Vendor Registration | 10456 | Passed | Exactly once |

### 5.2 Operator-confirmed (reported to Frontend)

- Demo and Production deployments succeeded.
- The website showed its success message for the three submissions above.

### 5.3 Frontend, live and read-only (2026-12-23, 20:24 to 20:34 UTC)

HTTP requests plus headless Chromium, English at 1440 px and Arabic at 390 px. Nothing was submitted: the browser was set to block any write to the CMS, and none was attempted.

| Check | Demo | Production |
| --- | --- | --- |
| 20 EN/AR pages: status 200, canonical on the site's own address | Pass | Pass |
| `robots.txt` and all 78 sitemap addresses (26 pages plus language links) use the site's own address | Pass | Pass |
| About: all 11 CMS members in EN and AR, no preview portraits | Pass | Pass |
| Biography dialog | 11 of 11 open and close, EN and AR | 11 of 11 open and close, EN and AR |
| Contact: new address shown, old one absent, EN and AR | Pass | Pass |
| Turnstile widget loads with the site's own key, EN and AR | Pass | Pass |
| Service, Project and Vendor submit button | Disabled, as intended | Enabled |
| Careers page: no form and no file upload | Pass | Pass |
| Careers option on Contact | Submit disabled | Submit shows "unavailable", nothing sent |
| Every Home and About image address returns an image | 108 of 108 | 107 of 107 |
| `/_next/image` requests | 0 | 0 |

The real Turnstile challenge did not complete in the automated browser, so 5.1 is the only evidence of a full live submission. These checks do not show the deployed commit directly; the behavior matches `e91b478`.

### 5.4 Frontend, local, before deployment

- The Production package was built from the extracted ZIP on Windows. All 52 form checks passed in English and Arabic with CMS requests intercepted and a stand-in for the Turnstile token.
- The full unit and E2E suites were not re-run on `e91b478`. The last full run belongs to the `0a7e85e` validation; the 69 form and Turnstile unit tests were re-run and passed.

## 6. Email delivery and manual monitoring

**Email delivery: pending Infoline IT.** It has not been configured or tested for any form. The website shows success once an inquiry is stored, whether or not an email is sent, so a missing email is not visible to the visitor or to the team.

Until delivery is verified for all three forms:

- A named owner and a backup check the CMS for new Service, Project and Vendor entries. Suggested minimum: twice every business day, because the site promises a reply within one business day.
- They record who handled each entry and when, and reply to the visitor themselves.

| Role | Name |
| --- | --- |
| Monitoring owner | **Assignment pending** (PM / Infoline) |
| Backup | **Assignment pending** (PM / Infoline) |

To close this: Infoline IT configures delivery, one authorized test per form is received by the intended recipients, and the result is recorded here.

## 7. Credential management

- Turnstile secret keys belong only in the backend configuration. They must never be in this repository (it is public), a ZIP, a `NEXT_PUBLIC_*` value, release notes, tickets or chat.
- Share secrets only through an approved secure channel, and limit access to the people who run the backend and Cloudflare.
- Each environment has its own key pair. Do not reuse one across Demo and Production.
- Rotate a secret whenever it may have been seen by anyone else: create the new one in Cloudflare, update the backend, then confirm that one authorized submission still verifies. The site key does not change, so no frontend rebuild is needed.
- The same rules apply to the email credentials IT will configure.

## 8. Rollback

**Not rehearsed.** Choose the smallest step that fixes the problem.

| Situation | Action |
| --- | --- |
| Production forms must be turned off, rest of the site is fine | Rebuild the Production package from `e91b478` with `NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS=true`, then Preview and Publish. A runtime setting has no effect |
| Production release itself is faulty, or forms must go off using an existing package | Upload `infoline-godaddy-0a7e85e-production.zip`, SHA-256 `943a89977863571be36b58357843b4d25414c47eeac49f143519b6305f66f4ed` |
| Demo release is faulty | Upload `infoline-godaddy-0a7e85e-demo-turnstile.zip`, SHA-256 `227b7dd9781f61e64c677d3a76491542e3a13a6e6ce7039b9678a9793e0a3d88` |

- Both `0a7e85e` packages keep the Next.js security patches, have forms **disabled**, and bring back the old address and the earlier Leadership integration.
- Do not return to `0e5b9b9` or older: those run Next.js 16.3.1.
- Do not turn off backend enforcement to work around a Turnstile fault. The website still requires a token, so it would not restore the forms and would remove the protection.
- Entries already stored in the CMS are not affected by any of these steps.
- After any rollback, check the sitemap address, the Contact form state and the images.

## 9. Known limitations and follow-ups

| # | Item | Owner | Note |
| --- | --- | --- | --- |
| 1 | Email delivery | Infoline IT | Section 6 |
| 2 | Monitoring owner and backup | PM / Infoline | Section 6. Needed now, because the forms are live |
| 3 | Acceptance entries 10454 to 10456 | Backend / Infoline | Mark them as tests or remove them, so nobody treats them as real inquiries |
| 4 | Careers wording on Contact | Frontend | The Careers option says submissions are unavailable "in this Preview", also on Production. Nothing is sent. Needs a text change |
| 5 | `www.infoline.om` | IT / Frontend | It serves the pages itself, with its own canonical address, instead of redirecting to `infoline.om`. Search engines can see two copies. Redirect it, or fix the canonical |
| 6 | CMS test entries in the sitemap | Content Team, then Frontend | `event-no-end-date-edge-case` and `minimal-article-edge-case` are still listed |
| 7 | GoDaddy image handling | IT / GoDaddy | Addresses with `?url=` still return 404. `NEXT_IMAGE_UNOPTIMIZED=1` stays, so images are served at original size |
| 8 | Leadership heading and intro | Content Team | Still empty in both languages |
| 9 | Leadership publication approval | PM / Client | Content is now published from the CMS. No separate Management or HR approval is on record here |
| 10 | Careers applications | PM / Client | Off until the destinations are approved |
| 11 | Invalid CMS button links | Content Team | Carried over from `0a7e85e`; the app hides those buttons |
| 12 | Other `0a7e85e` items | See [Production closure](production-release-closure-0a7e85e.md), section 10 | Dependency advisories, GitHub integration, dashboard warning, preview assets, Search Console |

Closed by this release: Demo's `robots.txt` address and Demo's deployment file (items 1 and 2 of that list), form activation with Turnstile (item 8, except email), and the live biography dialog check (part of item 4).

**Coverage limits:** Frontend's checks used Chromium only, with no Firefox, Safari or physical device. Rate limiting and rejection of a bad token were not tested against the live backend.

## 10. Change control

This closure is documentation only. No application code, dependency, CMS content, hosting setting or deployment was changed, and Frontend sent no submission.
