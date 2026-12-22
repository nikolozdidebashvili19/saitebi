# 05 — Business owner dashboard

## Tasks
- [x] Website list with name, status, subscription status, trial end / next billing, monthly AI edit usage, URL — all from server data (`src/server/website-dto.ts`).
- [x] Thumbnail: letter placeholder for now. Real preview thumbnails come with the renderer (ticket 10).
- [x] Actions available now: create, settings (name, business type, site language), open site (when published), delete with confirmation.
- [ ] Actions added by their own tickets, so no button exists before it works: edit (11), preview (10), publish/unpublish (13), manage business info beyond basics (07), images (08), subscription (14), analytics (Phase 2).
- [x] Empty state, loading skeleton (list page), error state with retry.
- [x] REST API: `GET/POST /api/websites`, `GET/PATCH/DELETE /api/websites/[id]` — auth, Zod validation, body-size caps, ownership checks, explicit response shapes.
- [x] Multiple websites per account, each with its own subscription, usage and deployment status.
- [x] Responsive layout, language switcher, sign out.

## Acceptance
- [x] A user only ever sees and changes their own websites — API tests cover 401, 404 for other users' sites on every method, 422 validation, 413 size cap.
- [x] Delete requires confirmation, is refused (409) while a subscription is live, and removes versions and media records. Deleting stored image files is wired in ticket 08.
- [x] Create → settings → rename → dashboard → delete verified in the browser (desktop and mobile).
