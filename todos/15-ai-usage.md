# 15 — AI usage management & cost protection

Every AI call goes through `reserveAiUsage` / `completeAiUsage` in `src/server/ai-usage.ts`.

## Tasks
- [x] One gate for every AI call: signed-in owner, confirmed email, subscription (building is free before subscribing), monthly allowance per website (generation 1, edits 40, major 5), concurrency, input and output size.
- [x] Reserve-then-commit accounting behind a lock per account; model, tokens, estimated cost and outcome recorded. Reservations of crashed requests stop counting after 10 minutes.
- [x] Request limits per account: 6 a minute, 60 a day, 3 generations a day. Failed requests count, because they cost money.
- [x] Free AI capped at 5 USD of cost per account and month, across websites without a subscription.
- [x] Platform-wide monthly spend cap (200 USD); setting it to 0 switches AI off.
- [x] Limits read from `PlatformSettings` with defaults; the screen for changing them is ticket 16.
- [x] Usage meter in dashboard and editor from server data only.
- [x] Clear messages for every limit (ka/en).

## Acceptance
- Parallel requests cannot exceed the allowance (tested).
- Tampering with frontend counters has no effect: no request carries one.

## Known limits
- Costs are estimates from list prices; a call that times out at the provider is recorded without its tokens.
- The spend cap can be passed slightly when several accounts start requests at the same moment.
