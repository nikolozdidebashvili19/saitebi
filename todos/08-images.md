# 08 — Image uploading

**Storage:** Cloudflare R2 (S3 API via `aws4fetch`). Development without R2 keys writes to `public/dev-uploads` (gitignored); production requires the `R2_*` variables.

## Design
- Uploads go through our API so the server checks every byte. The browser first downsizes photos to ≤2560 px (fast uploads, converts iPhone HEIC in Safari), keeping them under the 4 MB request limit (Vercel caps bodies at 4.5 MB).
- The server decodes each file with `sharp` (type judged from the bytes, not the name), rejects non-images, SVG, tiny images and decompression bombs, applies camera rotation, strips all metadata (GPS included) and stores WebP at 640/1280/1920 px (never upscaled) under `sites/{websiteId}/{mediaId}/{width}.webp`.

## Tasks
- [x] Storage adapter (`src/server/storage.ts`): R2 + dev-only local storage; secrets server-side.
- [x] Upload endpoint `POST /api/websites/[id]/media` (multipart): auth, ownership, size limit checked from the header before reading, per-website photo limit, content validation.
- [x] Image optimization and responsive sizes (`src/server/images.ts`).
- [x] UI (wizard "Photos" step, after business info): drag-and-drop, previews, remove, replace (logo/cover), reorder; groups logo, cover, interior, products, team, other.
- [x] `Media` records tied to `websiteId`; `PATCH` (role, alt), `DELETE`, `PUT …/media/order`.
- [x] Deleting a website deletes its files; deleting a photo unlinks team members using it; a photo used in the live content cannot be deleted.
- [x] Team member photos: picked from uploaded team photos in the details step; server checks they belong to the website.
- [x] Never substitute stock imagery: only uploaded media ids are allowed in content (schema, ticket 06).
- [x] Optional per-item images for services, products and menu items.
- [x] Upload rate limiting beyond the per-website photo limit: 60 a minute per account (ticket 17).
- [ ] Real R2 not yet exercised — needs the bucket, API token and public custom domain.

## Acceptance
- [x] Invalid, oversized, foreign-owned uploads rejected server-side (tested); failed uploads leave no files or records.
- [x] Browser: logo, interior and a 4.8 MB photo (downsized in the browser to fit) uploaded; reorder, remove, reload, team photo link and website deletion verified against dev storage.
