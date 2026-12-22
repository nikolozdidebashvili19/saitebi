# 16 — Admin dashboard

Services in `src/server/admin/`, pages in `src/app/admin/`, API in `src/app/api/admin/`. First admin: `npm run admin:grant -- email`.

## Tasks
- [x] Role-protected `/admin` (server-side checks on every route and action).
- [x] Users: list, search, details, suspend/restore, give and take admin rights. Nobody can change their own access.
- [x] Websites: list, search, details, deployment status, suspend/restore, take offline.
- [x] Subscriptions: active, trials, ended, failed payments, MRR (paid subscriptions that will renew).
- [x] AI usage by month: totals, per user/website, estimated cost, average per website, failures, websites near their limit.
- [x] Platform settings: price, trial length, AI limits and model, designs, website features.
- [x] Audit log of admin actions, written before each change.

## Acceptance
- Non-admins are refused on every admin route and page. A test finds the routes and pages itself, so new ones are covered. The API answers 403; pages answer 404, so the area is not advertised.
- Settings changes take effect server-side without redeploy (tested; the landing page price updates at once too).

## Known limits
- Suspending an account does not take its websites offline or stop payments; the dialog says so.
- Subscriptions are cancelled in Dodo, not here.
