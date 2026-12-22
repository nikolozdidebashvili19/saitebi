# Implementation Tickets

Source of truth: [PRODUCT.md](../PRODUCT.md) (what) and [CLAUDE.md](../CLAUDE.md) (how).
Tickets follow the build order from CLAUDE.md §12. Finish and verify one before starting the next.

Status: `[ ]` todo · `[~]` in progress · `[x]` done

| # | Ticket | Status |
|---|--------|--------|
| 01 | [Project foundation & architecture](01-foundation.md) | [x] |
| 02 | [Internationalization (Georgian / English)](02-i18n.md) | [x] |
| 03 | [Database models](03-database-models.md) | [x] |
| 04 | [Authentication](04-authentication.md) | [x] |
| 05 | [Business owner dashboard](05-dashboard.md) | [x] |
| 06 | [Template system & block library](06-templates.md) | [x] |
| 07 | [Business creation wizard](07-wizard.md) | [x] |
| 08 | [Image uploading](08-images.md) | [x] |
| 09 | [AI website generation](09-ai-generation.md) | [x] |
| 10 | [Website rendering engine](10-rendering-engine.md) | [x] |
| 11 | [Visual editor (click-to-select)](11-visual-editor.md) | [x] |
| 12 | [AI editing, draw-to-select, undo/redo, versions](12-ai-editing.md) | [x] |
| 13 | [Website publishing & multi-tenant hosting](13-publishing.md) | [x] |
| 14 | [Subscriptions & payments](14-payments.md) | [~] |
| 15 | [AI usage management & cost protection](15-ai-usage.md) | [x] |
| 16 | [Admin dashboard](16-admin.md) | [x] |
| 17 | [Testing, security review & optimization](17-testing-hardening.md) | [x] |
| 18 | [Online booking](18-online-booking.md) | [~] |

## Open decisions (need the owner's input before the relevant ticket)

- ~~**Payment provider**~~: Dodo Payments, card required before publishing (decided).
- ~~**Email**~~: Resend (decided).
- ~~**LLM provider/model**~~: Claude API, default Claude Opus 5.5 at medium effort; changeable in platform settings (decided).
- **Platform root domain** for tenant subdomains (ticket 13), e.g. `*.platform.ge`.
- ~~**File storage**~~: Cloudflare R2 (decided).
- **Hosting** (ticket 13): Vercel with wildcard domain is the assumed default.

## Definition of done (every ticket)

- TypeScript, ESLint and relevant tests pass.
- All user-facing text exists in both `ka` and `en`.
- Server-side validation (Zod) and ownership checks on every route.
- No placeholder or fake functionality.
