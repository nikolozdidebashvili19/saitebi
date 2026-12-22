# 12 — AI editing, draw-to-select, undo/redo, versions

The AI never writes the website. It returns a short list of operations (`src/lib/site/ai-edit.ts`); the server applies only the allowed ones, validates the whole site, and returns a proposal. The owner previews it and applies it through the normal save, which checks everything again.

## Tasks
- [x] Edit request API `POST /api/websites/[id]/ai-edit` `{instruction, selection, baseRevision}`: the model sees only the selected nodes (and their items), their editable text, read-only facts, image slots, the owner's photo ids, allowed layouts and move/remove rights. Whole-site requests also get the theme.
- [x] Operations: `set_text`, `set_variant`, `set_image`, `move`, `remove`, `set_theme` (whole site only). Never prices, durations, names, dates, button targets, contact data; fixed sections (menu, banner, footer) cannot be removed; colors must stay readable; photos must be this website's. Rejected operations are logged, never applied.
- [x] Proposal is not saved; invalid or unusable AI output → one retry → error, site unchanged, usage recorded as failed (cost tracked, allowance not charged).
- [x] Draw-to-select: rectangle over the canvas → parts mostly inside the box (a covered section wins over its items; a small box picks the smallest part containing it), up to 20. Click selects one part. Node ids are sent, not screenshots.
- [x] Preview before apply for every AI change: proposal shown in the canvas with changed parts outlined; Apply / Discard; hand edits and undo paused while previewing.
- [x] Undo/redo (ticket 11) covers applied AI edits and restores. Versions: applied AI edits and restores always get their own restore point (note = the request); History tab lists them (`GET /versions`) and restores any (`POST /versions/[n]/restore`, revision-checked, re-validated; versions using deleted photos are refused).
- [x] Suggested prompts in the AI panel.
- [x] Nothing selected = major redesign (separate allowance, `major_edit`); otherwise `edit`. Allowance shown in the panel (`GET /ai-edit`).
- [x] Gated by `reserveAiUsage`: monthly per-website limits, concurrent requests, platform spend cap, input length (`aiMaxInputChars`), output tokens, email confirmed, owner only, no edits while generating, revision must be current (unsaved edits must be saved first).

## Notes / not done
- [ ] Freehand (lasso) drawing — rectangle only.
- [ ] Adding new sections or new list items with AI (it explains that the owner can add items in the editor).
- [ ] AI edits use the generation model/effort settings; a separate edit model setting belongs to the admin dashboard (ticket 15).
- [x] AI without a subscription is limited by the free spending cap (tickets 14 and 15).
- Not tested against the real Claude API (no key in development); the request/response path is covered with a fake writer and the shared Claude call code is the same one generation uses.

## Acceptance
- [x] Unrelated content is byte-identical after an edit (tested).
- [x] Invalid AI output is rejected without changing the site (tested).
- [x] Verified in browser: draw over two services → exactly those selected; request without a key → "not available", nothing charged; proposal preview with green outlines; Apply → saved as "AI edit" version; restore version 2 → content back, new "restored" version; Undo after restore → saved.
