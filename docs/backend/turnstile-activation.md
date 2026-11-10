# Turnstile activation runbook (frontend readiness, Sprint 4)

Status: frontend implemented and mock-tested; production activation PENDING.

## Frontend behaviour
- Widget renders only when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set (build-time, public). Unset = inert, no script, empty `turnstileToken` (unchanged).
- Key set = protection "required": submit is blocked client-side without a token (translated message), and when the widget fails to load/errors a distinct "reload" message is shown.
- Tokens are single-use: the widget is reset and the token cleared after every submit attempt and on expiry.
- A `validationErrors` entry whose field starts with `turnstile` shows the translated verification message (never server English text). Any other `success:false` without field errors (including rate limit) shows the existing translated "wait a few minutes" error; input is preserved.
- `success:true` + `emailSent:false` is success (entry is stored); no copy claims email delivery. `entryId:0` honeypot handling unchanged.
- Not covered: Careers `Apply` component is not rendered (client approval pending), so it was not changed. Backend's exact token-rejection payload is unconfirmed; the frontend also handles it as a generic error.

## Activation order (not performed)
1. Infoline provides site key + secret; approve widget domains in Cloudflare.
2. Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` on the frontend host and rebuild (key is inlined at build). Backend enforcement still OFF: safe, tokens ignored.
3. Verify the real widget/token flow in a browser on the target domain (EN/AR, 390px).
4. Backend sets the secret key and enables enforcement.
5. Authorized end-to-end submission per form; then release approval.
Do NOT enable backend enforcement before step 2 is deployed, or all submissions are rejected.
