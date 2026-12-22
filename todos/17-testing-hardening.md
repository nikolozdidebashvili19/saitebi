# 17 — Testing, security review & optimization

## Tasks
- [x] Test suite for: auth, website ownership, AI limits, subscription validation, payment webhooks, publishing, patch validation. `ownership.test.ts` finds every `/api/websites/[id]` route by itself and fails when a new one is not listed.
- [x] Security pass: XSS, CSRF, injection, upload abuse, rate limiting, secrets exposure, headers/CSP.
  - Content security policy with a one-time code per request, on the app and customers' websites; HSTS and other headers.
  - Changes requested by another origin are refused in `src/proxy.ts`. Needed because customers' websites share the app's root domain, so SameSite cookies do not separate them.
  - Limits: 60 uploads a minute and 20 new websites an hour per account.
  - Names containing a link are left out of emails, so nobody can send spam through the sign-up form.
  - `npm audit --omit=dev`: 0 known vulnerabilities. No secret values in the browser files.
- [x] Responsive and Georgian-typography QA of platform UI and generated sites: 26 pages at 390 and 1440 px, in both languages, without sideways scrolling or policy violations.
- [x] Performance (production build on a local machine): a published site answers in about 15 ms and loads about 205 KB of compressed scripts and styles, cached for a year. Pages are not cached on purpose, so suspension and expiry apply at once.
- [x] Observability: page and API errors in the log and, with `ALERT_EMAIL`, by email; backups and a launch checklist in the README.
- [x] Final acceptance against PRODUCT.md §13 MVP list: all 20 items are built. Outside services ran only as local stand-ins.

## Left for launch
- [ ] Real keys: Claude API, Resend, Google, R2, Dodo (README, "Before launch").
- [ ] Database backups switched on, and one restored.
- [ ] Lighthouse on the real domain.
