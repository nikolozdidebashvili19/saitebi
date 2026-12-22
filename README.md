# Saiti

AI website builder for Georgian businesses. See [PRODUCT.md](PRODUCT.md) for the product spec and [todos/](todos/README.md) for implementation tickets.

## Setup

```powershell
npm install
copy .env.example .env.local   # fill in values
npm run db:setup   # once, after MONGODB_URI is set
npm run dev
```

## Published websites

One deployment serves every customer website. `src/proxy.ts` maps `{subdomain}.{PLATFORM_ROOT_DOMAIN}` to the published copy of that site; everything else is the app. In development, published sites open at `http://{subdomain}.localhost:3000` with no extra setup.

### Domain and SSL (Vercel)

1. Point the root domain to Vercel's nameservers (`ns1.vercel-dns.com`, `ns2.vercel-dns.com`).
2. In the project's domain settings add the root domain (`your-domain.ge`), `www`, and the wildcard `*.your-domain.ge`. Vercel issues and renews one wildcard certificate for all customer addresses.
3. Set `PLATFORM_ROOT_DOMAIN=your-domain.ge` and `BETTER_AUTH_URL` to the app's own address (`https://your-domain.ge`, or for example `https://app.your-domain.ge`).
4. Run `npm run db:setup` against the production database: the unique index on addresses is what stops two sites from taking the same one.

If the nameservers cannot be moved, see [Vercel's guide](https://vercel.com/docs/platforms/multi-tenant-platforms/configuring-domains) on delegating the certificate check from another DNS provider.

## Payments (Dodo Payments)

An owner adds a card before publishing. The first month is free once per account, then the card is charged every month until the owner cancels. Do these steps in Dodo's **test mode** first, then again in live mode with live keys.

1. Create an account at [dodopayments.com](https://dodopayments.com) and complete the business and payout verification (needed for live payments only).
2. Create one **subscription product**, billed monthly, with a base price of your choice. Turn on **Localized pricing → By currency** and add **GEL 50.00**. Set the price as **tax inclusive**, so customers pay exactly 50 ₾.
3. Under **Developer → API keys** create a key, and under **Developer → Webhooks** add `https://your-domain.ge/api/webhooks/dodo` with all `subscription.*` events.
4. Set the variables on the server: `DODO_PAYMENTS_ENVIRONMENT` (`test_mode` or `live_mode`), `DODO_PAYMENTS_API_KEY`, `DODO_PAYMENTS_WEBHOOK_KEY`, `DODO_PAYMENTS_PRODUCT_ID` and a random `CRON_SECRET`.
5. Run `npm run db:setup`: a unique index is what prevents two subscriptions for one website.

The price is stored in two places: Dodo charges the product's price, while the app shows the one in its platform settings. Change both together. If they differ, the server log says so for each new subscription.

After a failed payment the website stays online for 7 days (platform settings), unless a grace period is switched on in Dodo, whose deadline is then used. `vercel.json` starts `/api/cron/billing` every morning: it sends the reminder three days before a free month ends and catches up on lost webhooks. On another host, call that address daily with the header `Authorization: Bearer <CRON_SECRET>`.

## Administration

`/admin` is for accounts with the `admin` role: users, websites, subscriptions, AI usage, settings and a log of every change. Give the first admin the role from the command line, after registering in the app and confirming the email address:

```
npm run admin:grant -- you@example.com
```

Further admins are added in `/admin/users`. The price shown in the app is a setting there, but Dodo charges the price of its own product: change both.

## Operations

- **Errors.** Every server error is written to the log with its route. Set `ALERT_EMAIL` to also get an email about page and API errors (failed publishing included), a failed website build, rejected Claude credentials, a reached AI spending limit, and payments to refund or with the wrong price. The same problem is reported at most once an hour. Alerts go out through Resend, so they cannot report that Resend itself is down.
- **Backups: database.** The app does not back itself up. Use a MongoDB plan with automatic backups (not every plan includes them), or run `mongodump --uri "<MONGODB_URI>" --gzip --archive=saiti.gz` daily to a different provider. Restore one into an empty database with `mongorestore` before launch: an untested backup is not a backup.
- **Backups: photos.** They are only in the R2 bucket and not part of a database backup. Copy the bucket regularly, for example with `rclone sync`.
- **Security.** `src/proxy.ts` sets the content security policy and refuses changes requested by other websites; `next.config.ts` sets the other security headers. A new external script, frame or image host must be added in `src/lib/content-security-policy.ts`, or browsers will block it.
- **Sender limits** use the first `x-forwarded-for` address, which Vercel sets itself. On another host, make sure the proxy in front replaces that header instead of passing on the visitor's.

### Before launch

1. Set every variable in `.env.example`. Without `RESEND_API_KEY` and `EMAIL_FROM` signing in, and every page behind it, fails in production.
2. Run `npm run db:setup` against the production database, now and after every update that changes models.
3. Register, confirm the email address, then run `npm run admin:grant`.
4. Try each outside service once with real keys: a confirmation email, Google sign-in, a photo upload, building and editing a website with AI, and a payment in Dodo's test mode.
5. Publish a website and open it on a phone; run Lighthouse on its real address.
6. Restore a backup.

## Checks

```powershell
npm run typecheck
npm run lint
npm test
npm run build
```
