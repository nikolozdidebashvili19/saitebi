# 07 — Business creation wizard

Steps 2–8 of PRODUCT.md §4, at `/dashboard/sites/[id]/setup/[step]`.

## Tasks
- [x] Stepper shell: progress (step list on desktop, bar on mobile), back/continue, each step saved to the server, resumable. Steps open in order; jumping ahead redirects to the first unfinished step.
- [x] Business: name + type (creating a website completes this step).
- [x] Design template: choice of the category's active templates, with swatches drawn from each template's theme.
- [x] Business information: descriptions, address, phone, email, Instagram/Facebook/TikTok/website, hours per day (closed, or open/close; unset days are left out).
- [x] Photos — added in ticket 08 (step 4).
- [x] Features: only what the category offers and the admin allows; recommended set pre-selected on first visit.
- [x] Details: repeatable blocks with "Add another"/"Remove" for services & prices, products, menu, memberships, schedule, team, offers, reviews, FAQ, plus booking instructions — only for selected features. Hidden lists are kept.
- [x] Design preferences: up to 3 brand colors, style, font style, light/dark/as-template, free-text instructions; everything optional.
- [x] Review: summary with an edit link per step; "Finish setup" marks the wizard complete.
- [x] "Generate website" on the review step (ticket 09).
- [x] Server-side validation (Zod) for every step, errors shown next to the field in ka/en. Server enforces: category's features only, active template of the same category, progress never moves backwards, changing business type drops features/template that no longer fit.
- [x] "Continue setup" on the dashboard card and settings page for drafts.

## Acceptance
- [x] Full walkthrough verified in the browser in Georgian (desktop) and English (mobile): validation errors, saving, resume, review, finish.
- [x] Found and fixed in the walkthrough: blank optional fields were stored as null and the read discarded all details. Regression test added.
