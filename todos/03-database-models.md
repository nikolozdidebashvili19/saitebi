# 03 — Database models

**Goal:** MongoDB (Atlas) + Mongoose models with indexes and ownership-safe access helpers.

## Tasks
- [x] Cached Mongoose connection (`src/server/db.ts`) safe for serverless.
- [x] Models: `User`, `Website`, `Template`, `Subscription`, `AIUsage`, `WebsiteVersion`, `Media`, plus `PlatformSettings` (price, trial days, AI limits, feature flags) and `AuditLog`/`RateLimit` as needed.
- [x] Indexes: `Website.userId`, unique `Website.subdomain`, `Subscription.websiteId` (unique active), `AIUsage {websiteId, createdAt}`, `WebsiteVersion {websiteId, versionNumber}` unique, `Media.websiteId`.
- [x] Zod schemas mirroring models for input validation.
- [x] Data-access layer where every query takes `userId` for owned resources (`getOwnedWebsite(userId, id)`) — no raw cross-user lookups in routes.
- [x] Setup script (`npm run db:setup`): builds indexes and creates default platform settings. Template seeding moves to ticket 06.
- Note: `AuditLog` and rate-limit storage are deferred to tickets 15–16, where they are first used.

## Acceptance
- Models compile; indexes created; ownership helper unit-tested (user A cannot read user B's website).
