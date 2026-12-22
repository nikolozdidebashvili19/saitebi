# 13 — Website publishing & multi-tenant hosting

Publishing copies everything visitors see (content, business info, photos) into one `PublishedSite` document. Visitors only ever see that copy, so later edits stay private until published again. One app serves all sites by address; there are no per-customer deployments.

## Tasks
- [x] Single multi-tenant app: `src/proxy.ts` rewrites `{subdomain}.{PLATFORM_ROOT_DOMAIN}` to `src/app/published/`. At a site address nothing of the app is reachable except the form endpoint; `/published` is not reachable on the app itself.
- [x] Publish / update / unpublish (`POST` / `DELETE /api/websites/[id]/publish`, `src/server/publishing.ts`): owner, confirmed email, active subscription or trial, valid content. The copy is replaced in one write; one operation at a time per site.
- [x] Addresses: 3–40 characters (a–z, 0–9, hyphen), reserved words, unique index, free suggestion made from the business name (Georgian is transliterated). Changing the address frees the old one.
- [x] Status `unpublished | publishing | published | failed | suspended` with the last error shown to the owner. A failed update keeps the old version and address online.
- [x] Subscription check on every visit and form submission (`src/server/subscription-access.ts`, by dates and not only status). Expired or suspended → notice page (404, not indexed); the site returns by itself when the subscription is active again.
- [x] No page cache: each visit reads the current copy through indexed lookups, so publishing, unpublishing and expiry apply at once and nothing needs revalidating. Images have permanent addresses and can be cached.
- [x] SEO per site: canonical and language links, `robots.txt`, `sitemap.xml`, page language, the business logo as the tab icon. Bilingual sites get a language switch and `/en` (or `/ka`) once the content has that language.
- [x] Photos removed from the draft keep their files while the published copy shows them. A new logo or cover now takes the old one's place in the content too.
- [x] Domain and SSL setup described in `README.md`.
- [ ] (Phase 2) custom domains.

## Notes / not done
- Nothing creates subscriptions yet (ticket 14), so for now owners see "needs an active subscription or trial". Use `assertSubscriptionActive` / `grantsAccess` there. An `active` subscription gets 2 days of leeway for a late renewal notice.
- Administrators suspend a site by setting `deployment.status` to `suspended`; the screen for it is ticket 16.
- The wildcard domain and certificate are not tested: there is no domain or hosting yet.

## Acceptance
- [x] Publishing, updating and unpublishing one site never affects another (tested).
- [x] Unpaid/expired site cannot be published or served (tested).
- [x] Verified in browser at `nino-salon.localhost:3000`: blocked without a subscription, reserved address refused, publish, form sent from the live site (phone width), edit then publish changes, expired trial → notice page, renewed → back online, take offline.
