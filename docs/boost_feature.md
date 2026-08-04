# Boost

Optional paid power-up. **Playing a feud remains free** — Boost never gates
entry, an attempt, or a leaderboard placement.

Boosts are designed per game, because the games don't share mechanics. Road
Hopper is the first and currently the only one wired up.

## Road Hopper

$3.00 buys one Boost. Boosts are bought **before** entering the game, from the
registered-player panel on the feud page (next to Start Attempt). During a run,
the star button spends one: the chicken turns translucent and passes through
**cars, trucks and trees** for 5 seconds. The star is disabled when the player
has none left, and there is deliberately no purchase path inside the game — the
run is never interrupted by a checkout redirect.

The star sits at `top: 56px` in the game overlay rather than in the corner,
because the game's own `#timer` is anchored at `top:20px / left:20px` (and
10px / 8px at the mobile breakpoints) and the button was covering it.

What that's actually worth: in Road Hopper a car hit doesn't kill you, it calls
`restoreToLastGrassCheckpoint()` while the timer keeps running, and trees just
block the move. So a Boost buys **time** — no knock-back, and straight-line
hopping through forest lanes.

## Fairness marker

A yellow star appears next to a player's name on the leaderboard when their
**best** time was set on a boosted run. It sits immediately right of the
username, before the rank change arrow.

The flag is derived server-side and is not something a player can decline:

- `POST .../boost/activate` writes a `feud_boost_activation` row at the moment
  the boost is debited.
- `functions/feud/40_boost_bind_activations.xs` binds each activation to the
  first attempt that player submits at or after the activation timestamp.
- `GET /feud/{feud_ref}/boost_flags` reports players whose
  `feud_entry.best_attempt_id` matches a bound activation.

Nothing in that chain reads a client-supplied "was this boosted?" field, so
dropping a request or editing a payload cannot hide a star. The one bias is
deliberate: a boost fired on an abandoned run binds to the player's next
completed run, which over-discloses rather than under-discloses.

## Money flow

1. `POST /payment/boost/checkout` — validates the player session, prices the
   purchase **from server env**, creates a Stripe Checkout Session, and records
   a `pending` `feud_boost_purchase` row.
2. Player pays on Stripe's hosted page and is redirected back to
   `/feud/{slug}?boost_session={CHECKOUT_SESSION_ID}`.
3. Two independent settle paths, both idempotent:
   - `POST /payment/boost/confirm` (browser, immediate)
   - `POST /payment/stripe/webhook` (Stripe, reliable)

Both call `functions/payment/43_boost_settle_session.xs`, which **re-reads the
session directly from Stripe** with the secret key before crediting, and checks
that the amount and currency Stripe collected match what was recorded. The
`credited_at` latch means only the first caller credits.

This is why the webhook does not need signature verification to be safe: it
treats its own body as untrusted and takes only a session id from it. A forged
POST cannot mint boosts, because Stripe will not report an unpaid session as
paid. Deduplication on `webhook_event.event_id` handles redelivery.

## Deployment checklist

**1. Push the backend to Xano.** ✅ Done — 16 documents pushed to workspace 1
(`Feud Backend`). Use an explicit `-i` filter rather than pushing the whole
directory: `my-workspace/` holds 204 `.xs` files from an old pull, and push
collects recursively, so a bare `-d .` would overwrite live objects with stale
copies.

```bash
xano workspace push -d . \
  -i "tables/4*_feud_boost_*.xs" \
  -i "functions/payment/*.xs" \
  -i "functions/feud/40_boost_bind_activations.xs" \
  -i "apis/payment/*.xs" \
  -i "apis/feud_gaming_platform/40*boost*.xs" \
  --dry-run     # drop --dry-run (add --force when non-interactive) to apply
```

The push reports "Unresolved References" for `feud`, `feud_player`,
`feud_attempt`, `webhook_event`, `utils/rate_limit_check` and `feud/get_by_ref`.
**This is a false alarm caused by `-i`** — the resolver only sees files in the
push set. Verified by pulling the workspace back: every reference imported
intact, with no placeholder statements. Expect the same warnings on any future
filtered push.

Note that Xano drops `?=0` defaults on int columns — the wallet counters come
back as plain nullable ints. Harmless here, because `boost_get_wallet` writes
zeros explicitly on insert and every read goes through `|first_notnull:0`.

Files pushed:

```
tables/40_feud_boost_wallet.xs
tables/41_feud_boost_purchase.xs
tables/42_feud_boost_ledger.xs
tables/43_feud_boost_activation.xs
functions/payment/40_boost_get_wallet.xs
functions/payment/41_boost_credit.xs
functions/payment/42_stripe_get_checkout_session.xs
functions/payment/43_boost_settle_session.xs
functions/feud/40_boost_bind_activations.xs
apis/payment/api_group.xs
apis/payment/400_payment_boost_checkout_POST.xs
apis/payment/401_payment_boost_confirm_POST.xs
apis/payment/402_payment_stripe_webhook_POST.xs
apis/feud_gaming_platform/403_..._boost_balance_POST.xs
apis/feud_gaming_platform/404_..._boost_activate_POST.xs
apis/feud_gaming_platform/405_feud_feud_ref_boost_flags_GET.xs
```

Push tables before functions, and functions before APIs.

**2. Xano environment variables.** `PAYMENT_PROVIDER_API_KEY` and
`APP_BASE_URL` already exist in `.env.local`; the rest are new and optional:

| Variable | Purpose | Default |
|---|---|---|
| `PAYMENT_PROVIDER_API_KEY` | Stripe secret key | required |
| `APP_BASE_URL` | Base for Checkout return URLs | `https://feuds.ca` |
| `BOOST_PRICE_CENTS` | Price of one boost | `300` |
| `BOOST_CURRENCY` | Stripe currency | `usd` |
| `BOOST_DURATION_MS` | Effect length | `5000` |

Set `BOOST_CURRENCY` explicitly — the default is USD and the platform is
`.ca`, so confirm which one the Stripe account should charge in.

**3. Stripe webhook.** Add an endpoint pointing at
`https://xjis-hj9i-gafl.n7e.xano.io/api:EJJ0vu-B/payment/stripe/webhook`,
subscribed to `checkout.session.completed`,
`checkout.session.async_payment_succeeded`, and `checkout.session.expired`.

**4. Verify the Checkout call once against Stripe test keys.** The one part of
this that can't be validated locally is how Xano's `api.request` form-encodes
the bracketed Stripe parameter names in
`apis/payment/400_payment_boost_checkout_POST.xs`. If Stripe rejects the create
call, that's where to look first.

## Known limitations

- **Concurrent activation.** Two `boost/activate` calls landing at the same
  instant can both read `balance = 1` and both succeed, since XanoScript has no
  transaction around the read-modify-write. Exposure is one extra boost per
  race; the ledger records both, so it's detectable after the fact.
- **The game runs on the player's machine.** Boost is debited server-side, so
  it can't be obtained for free — but the collision bypass itself lives in
  client JS, like the timer already does. A player who edits the game in
  devtools doesn't need to buy a Boost to cheat, and closing that hole means
  server-side run validation, which is a separate piece of work.
