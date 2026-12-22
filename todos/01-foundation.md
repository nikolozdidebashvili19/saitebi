# 01 — Project foundation & architecture

**Goal:** a clean Next.js app skeleton with conventions every later ticket builds on.

## Tasks
- [x] Scaffold Next.js (App Router) + TypeScript (strict) + Tailwind CSS + ESLint.
- [x] Add `src/` layout: `app/`, `components/`, `lib/`, `server/`, `i18n/`, `models/`.
- [x] Env handling: `.env.example`, typed/validated env loader (`src/lib/env.ts`, Zod). Secrets server-only.
- [x] Fonts: Georgian-capable UI font (Noto Sans Georgian / FiraGO) + Latin font, loaded via `next/font`.
- [x] Design tokens (colors, radius, spacing, type scale) in Tailwind/CSS variables. Neutral background, one accent.
- [x] Base UI primitives (Button, Input, Card, Skeleton, EmptyState, ErrorState) — shadcn/ui style, only as needed.
- [x] Shared API helpers: error type, JSON response helper, Zod request parsing.
- [x] Scripts: `typecheck`, `lint`, `test`.
- [x] `.gitignore`, README with setup instructions.

## Acceptance
- `npm run typecheck`, `npm run lint`, `npm run build` pass.
- Landing placeholder page renders Georgian text correctly.
