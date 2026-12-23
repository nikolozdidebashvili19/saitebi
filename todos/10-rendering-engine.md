# 10 — Website rendering engine

## Tasks
- [x] `Site` component (`src/site/`): all 17 section types with every layout variant, server-rendered; one renderer for preview, editor and published site (`ctx.mode` only toggles forms).
- [x] Theme → CSS variables; font pairings with a Georgian face behind every Latin font (`src/site/fonts.ts`); no uppercase on Georgian (avoids Mtavruli).
- [x] Responsive layouts (phone menu as a native disclosure, no JavaScript); checked on desktop and mobile.
- [x] SEO: title/description/Open Graph metadata helper, JSON-LD LocalBusiness built only from owner facts and safe inside `<script>`. Canonical URL, sitemap and robots per site come with publishing (ticket 13).
- [x] Working navigation anchors, phone/WhatsApp/email buttons from business info only, floating call/WhatsApp, Google Maps embed (no API key).
- [x] Contact and booking forms → `POST /api/sites/[id]/messages`: published sites only, honeypot, minimum fill time, rate limits (5/hour per sender, 100/day per site, salted IP hash, IP never stored), message stored (`SiteMessage`) and owner emailed in their language; a failed email never loses the message.
- [x] Images: stored WebP sizes in `srcset`, width/height set, lazy loading (hero eager).
- [x] Private preview `/preview/[id]` (owner only, noindex, language switch) and Preview links.
- [x] Owner inbox for received messages: `/dashboard/messages`, for all websites of the account, with a count of new ones in the menu.
- [ ] Template preview images for the wizard (ticket 06 leftover) — can now be rendered from blueprints with labelled sample content.
- [x] Map tiles draw (rechecked in ticket 17, with the content security policy on).

## Acceptance
- [x] Every one of the 29 templates renders all 17 sections (render test); text is escaped, never executed (tested with `<script>` in content).
- [x] Visual check of a sample salon site on desktop and mobile; fixed while running it: font loader build error, utility/stylesheet priority, preview bar covering the menu.
- [ ] Lighthouse run — after publishing (ticket 13), on a real domain.
