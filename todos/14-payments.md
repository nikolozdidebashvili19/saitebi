# 14 — Subscriptions & payments

**Provider:** Dodo Payments (decided). A card is required before publishing; building and previewing are free. Setup steps: README.md.

## Tasks
- [x] Provider adapter interface (`src/server/billing/provider.ts`), Dodo implementation (`dodo.ts`).
- [x] Per-website subscription: 50 GEL/month (price from `PlatformSettings`), first-month trial, one trial per account.
- [x] Checkout flow, card and invoice pages, cancel/keep, explicit consent to recurring billing (time stored).
- [x] Webhook endpoint: signature verification, safe to repeat, late events ignored; status sync.
- [x] Grace period on failed payment, then the site goes offline.
- [x] Prevent duplicate subscriptions per website; a second one is cancelled at the provider.
- [x] Trial reminder three days before the end, payment-failed email, daily catch-up for lost webhooks.
- [x] `assertSubscriptionActive` for publishing, `hasActiveSubscription` for serving, `assertAiIncluded` for AI (free while building).
- [ ] Try it with a real Dodo test account: checkout, renewal, failed card, portal. Until now only a local stand-in was used.

## Acceptance
- Forged webhooks rejected; replayed webhooks are no-ops (tested).
- Frontend payment state is never trusted (tested).

## Known limits
- The free trial is limited per account. A second account with another email gets its own trial.
- The price must be kept equal in the platform settings and in Dodo's product.
