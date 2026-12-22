# 04 — Authentication

**Library:** Better Auth (stable; Auth.js v5 is still beta). Users, sessions, accounts and verification tokens live in MongoDB (`users`, `sessions`, `accounts`, `verifications`, `rateLimits`). Email via Resend.

## Tasks
- [x] Better Auth: Google OAuth + email/password (built-in scrypt hashing, 8–128 chars). Google button shows only when `GOOGLE_CLIENT_*` is set.
- [x] Email verification (sent on sign-up, in the user's language) and password reset (1-hour links, other sessions revoked). Verification is required before publishing / trial via `assertEmailVerified` (used in tickets 13–14).
- [x] Database sessions with role (`user`, `admin`); `src/proxy.ts` redirects signed-out visitors from `/dashboard`, `/editor`, `/admin`.
- [x] Server-side guards: `requireUser()` / `requireAdmin()` for API routes, `requireUserPage()` / `requireAdminPage()` for pages (`src/server/session.ts`).
- [x] Login, register, forgot/reset password pages (ka/en) with loading and error states. Landing CTA links to registration.
- [x] Rate limits on sign-in, sign-up, reset and verification endpoints (database storage, production only). Suspended accounts cannot sign in, and existing sessions are rejected by the guards.
- [x] CSRF: Better Auth origin checks on all auth endpoints (trusted origin = `BETTER_AUTH_URL`).

## Acceptance
- [x] Register, verify, login, logout verified in the browser (email/password) against a throwaway database.
- [x] 401/403 behaviour unit-tested; sign-up, sign-in, suspension, verification and reset integration-tested.
- [ ] Google sign-in: not yet tested — needs real OAuth credentials.
- [ ] Resend delivery: not yet tested — needs an API key and a verified sender domain.
- [x] Rate limits: tested in ticket 17 (the sixth wrong password within a minute from one address is refused).
