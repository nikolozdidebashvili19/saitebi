# 11 — Visual editor (click-to-select)

Editor at `/editor/[id]`; the site renders in an iframe (`/editor/[id]/canvas`) with the same `Site` component as preview and publishing, so phone view is a true 390 px viewport.

## Tasks
- [x] Layout: canvas, side panel with tabs (Selected / Design / Page), top bar with save status, undo/redo, desktop/phone switch, site-language switch, preview link.
- [x] Click any part of the site: nearest `data-node-id` (section or list item) is selected, outlined, and opened in the panel; hover outline; links/buttons/forms inert in the canvas. Editor ↔ canvas talk via same-origin `postMessage` only.
- [x] Manual editing (unlimited, no AI): every section's text in all site languages, images (from uploaded photos), gallery photos, button labels, menu link labels, contact-section toggles, layout variant; list items add/move/remove (services, products, offers, team, reviews, FAQ, menu categories and dishes, memberships, schedule); sections move/remove (menu, banner, footer fixed; removing a section also removes links to it).
- [x] Design: 7 theme colors with a live readability warning, heading/text fonts, corners, spacing, floating buttons. Page: search title/description, section list.
- [x] Autosave 1.2 s after the last change, only when valid; field-level errors; no overlapping saves; warning before leaving with unsaved changes.
- [x] Undo/redo (100 steps, buttons and Ctrl+Z / Ctrl+Shift+Z outside text fields).
- [x] Server: `PUT /api/websites/[id]/content` — ownership, full schema, readable colors, only this site's photos, atomic revision check (stale tab or AI generation → reload prompt), no edits during generation, restore point per 10 minutes of editing (`WebsiteVersion`, source `manual`).
- [x] Selection model (node id + location helpers in `src/lib/site/nodes.ts`) ready for AI editing (ticket 12).

## Notes / not done
- [ ] Adding a new section type that the site does not have yet (needs copy → AI editing, ticket 12).
- [ ] Uploading photos inside the editor: "Manage photos" opens the photos step in a new tab; new photos appear after reloading the editor.
- After generation the content is the source of truth: editing a price here does not change the wizard's details, and regenerating rebuilds from the wizard data.
- Editing on phones works (panel below the canvas) but is cramped; a dedicated mobile editing flow is not designed.

## Acceptance
- [x] Selecting headings, items, sections works (verified in browser, desktop and phone view).
- [x] Manual edits never break the content schema: client validation blocks saving, server re-validates (tests: node helpers, save API).
- [x] Verified in browser: live canvas updates, autosave, required-field error, undo after a save, item price edit, contrast warning blocking a save, phone view.
