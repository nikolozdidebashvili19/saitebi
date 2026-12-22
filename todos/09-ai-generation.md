# 09 — AI website generation

## Design
- **AI writes copy, code builds the site.** `planContent()` decides sections (from template + selected features, dropping any with nothing real to show), layouts, theme (template + owner's brand color / light-dark / font preference, reverting to the template if unreadable), image placement and button targets. Owner lists (services, prices, menu, team, FAQ, reviews, offers, memberships, schedule) are copied verbatim. Claude writes only headings, intros, the about text, button/menu labels and SEO text (`src/lib/site/assemble.ts`).
- **Claude API** via `@anthropic-ai/sdk`: model and effort from platform settings (default `claude-opus-5-5`, effort `medium`, 16 000 max tokens incl. thinking), structured output (JSON schema built per plan, every site language required), cached system prompt, server-side refusal fallback (`fallbacks: "default"`). Answer validated against the schema, then the assembled site against the content schema.
- **Background job:** `POST /api/websites/[id]/generate` checks, locks (one run per website; stale locks recover after 10 min), reserves usage, replies 202 and runs the job with `after()`. Real phases (planning → writing → assembling → saving) are stored on the website and polled by the progress page.

## Tasks
- [x] Server-only Claude client wrapper with structured output; model configurable per task.
- [x] Pipeline: wizard data + template + media → plan → AI copy → assembled `WebsiteContent` → validation → one retry on cut-off/malformed output → saved as the next version.
- [x] Never invent facts: business facts never pass through the AI; prompt forbids inventing; owner lists copied verbatim.
- [x] Georgian-quality instructions (native word order, „“ quotes, polite form); bilingual copy when a second language is set.
- [x] Real progress, failure and retry handling; a failed regeneration keeps the existing site.
- [x] Usage gate (core of ticket 15): auth, verified email, finished wizard, monthly allowance per website (failures not charged), concurrent requests per account, daily generations per account, global monthly spend cap; tokens and estimated cost recorded per request, failed attempts included.
- [x] Fixed at the root: MongoDB driver `ignoreUndefined`, so optional fields are not stored as null in free-form data (bug found by the tests).
- [ ] Not tested against the real API — needs `ANTHROPIC_API_KEY`. Measure real cost and Georgian copy quality on a few sample businesses before launch.
- [ ] Owner-entered items appear only in the language they were written in; translating them into the second language is not done.
- [x] Preview of the generated site — ticket 10 (renderer).

## Acceptance
- [x] Output always passes schema validation or fails cleanly with a user-visible error (tested with a fake API: request shape, refusal, cut-off, malformed JSON, auth/API errors).
- [x] No unsupported fields or arbitrary code reach storage (content schema + media ownership check).
