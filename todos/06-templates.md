# 06 — Template system & block library

**Goal:** websites are structured data rendered by a fixed component library (no AI-generated code).

## Design decisions
- **Templates are blueprints, not demo sites.** A template = theme + layout variant per section type + section order. No copy, so no demo text can reach a published site; generation (09) fills content from the owner's data.
- **Business facts live only in `Website.businessInfo`.** Contact, map, footer and phone/WhatsApp/email actions read them at render time, so the AI cannot invent a phone number or address.
- **Georgian fonts:** only Noto Sans Georgian, Noto Serif Georgian and Google Sans support Georgian on Google Fonts. Font pairings (`classic_serif`, `soft_serif`, `modern_sans`, `friendly_sans`, `condensed_sans`; body `sans`, `serif`, `friendly_sans`) pair one of them with a Latin font. Loading them is ticket 10.

## Tasks
- [x] `WebsiteContent` schema v1 (`src/lib/site/content-schema.ts`): theme, SEO, 17 section types with layout variants, bilingual text, uploaded-media references only, https-only links, structural rules (unique ids, valid link targets, navigation first, footer last).
- [x] Section types: navigation, hero, about, services, products, offers, gallery, team, reviews, faq, menu, memberships, schedule, booking, contact, map, footer.
- [x] 6 style presets (elegant, modern, luxury, clean, bold, warm) and 29 templates, 2–4 per category, with category accents (`src/lib/site/templates.ts`).
- [x] Feature → section mapping and per-category available/recommended features (`src/lib/site/catalog.ts`); `planSite()` turns blueprint + features into the exact section list for generation.
- [x] Seeding via `npm run db:setup` (admin deactivation preserved); `GET /api/templates?category=` for the wizard.
- [x] Schema versioning (`schemaVersion: 1`).
- [x] Contrast checker (`src/lib/site/contrast.ts`); every template passes WCAG AA. Reused to validate AI theme edits (12).
- [ ] Template preview images — rendered from the blueprints once the renderer exists (ticket 10). The wizard (07) can show style name, description and color/font swatches until then.

## Acceptance
- [x] Every built-in template validates; stored blueprints are re-validated on read and invalid ones are skipped.
- [x] Templates in a category differ in theme and layout (tested); presets differ in fonts, radius, spacing, mode and hero layout, not just color.
- [ ] Visual check that templates look distinct — needs the renderer (ticket 10).
