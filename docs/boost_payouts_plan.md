# Boost payouts plan (host split + referrals)

Status: planning, 2026-09-28. Built and tested against the **FEUDS sandbox**
(`acct_1TLUaJCVy9tfQtpr`) before anything touches live money.

## Business rules (decided)

| Rule | Decision |
|---|---|
| Split basis | **Net** of Stripe's fee (the balance transaction's `net`), not the sale price |
| Normal feud | Host 60% / Feud 40% of net (was 50/50 until 2026-10-26 20:46 UTC; earnings recorded before then keep 50%) |
| Referred host's first feud | Host 60% / Feud 35% / referrer 5% of net. The 5% comes out of Feud's share (was 50/45/5) |
| "First feud" | The referred host's first feud to make a paid boost sale; stays first even if later cancelled or refunded (`referral/first_revenue_feud`) |
| Referral code | Entered only at signup (email form or post-Google prompt) |
| Hold | Earnings become payable 7 days after the sale |
| Schedule | Weekly automatic transfers |
| Who | Hosts and referrers in the US and Canada, via Stripe Connect Express (already onboarded through `stripe_connect_onboarding`) |
| Processor | Stripe only. The Finix plan in `payment_implementation_tracker.md` does not apply to boost payouts |

Rounding: each share is rounded down to the cent; any leftover cent stays with Feud.

## What Stripe allows (checked in the docs)

- A Canadian platform can transfer to connected accounts in the US and Canada
  (cross-border payouts: US, UK, EEA, CA, CH). This is not possible under the
  `recipient` service agreement; our Express accounts use the full agreement, so they're fine.
- Flow: **separate charges and transfers**. The boost is charged on the platform
  (as today), then `POST /v1/transfers` sends each share to the connected account.
- A transfer's currency must match the balance it's drawn from.
- A refund does not undo a transfer. We must reverse the transfer
  (`/v1/transfers/{id}/reversals`) or subtract the amount from the next payout.

## What the sandbox showed

A $10.00 USD test charge settled as **$14.18 CAD** (fee $1.10 CAD, net $13.08 CAD,
available 7 days later). The account has no USD balance, so USD sales are
converted to CAD. If the live account is the same:
- earnings are really in CAD, and US hosts would be converted a second time (CAD to USD) on payout;
- adding a USD bank account to the live account keeps USD sales in USD and
  avoids both conversions. **Owner to check.**

## Design

### Data

`boost_earning`: one row per sale per recipient (host, and referrer when it applies)
- `purchase_kind` (pack | combo | pass), `purchase_id`, `feud_id`
- `recipient_user_id`, `role` (host | referrer)
- `charge_id`, `gross_cents`, `fee_cents`, `net_cents`, `currency` (from Stripe's balance transaction)
- `amount_cents` (the recipient's share of net), `available_at` (sale + 7 days)
- `status`: held, available, paid, reversed
- `payout_id`

`host_payout`: one row per weekly transfer
- `recipient_user_id`, `amount_cents`, `currency`, `provider_transfer_id`
- `status`: pending, paid, failed
- `error`, `created_at`

### Jobs (Xano tasks)

1. **Record earnings** (hourly). Find paid purchases that have no earnings yet,
   fetch their charge and balance transaction from Stripe, and write the host
   and referrer rows. This reads the existing purchase tables, so the live
   checkout and webhook code stays untouched.
2. **Handle refunds** (hourly). For refunded purchases: mark unpaid earnings
   `reversed`; for earnings already paid, record a negative adjustment that the
   next payout subtracts.
3. **Weekly payout.** Add up each recipient's `available` earnings minus
   adjustments; skip anyone without a payout-ready connected account (their
   money waits); create one Stripe transfer each with an idempotency key; mark
   the earnings `paid`.

### API and UI

- Stats (Revenue) and Referrals tab switch from gross to net and read from
  `boost_earning`. The Referrals tab status becomes real (Incoming / Paid).
- Host payout setup screen on top of the existing Connect onboarding/status
  endpoints, plus a "Set up payouts" call to action when earnings exist but no
  account is ready.

### Keys and environments

- New Xano environment variable `PAYOUT_PROVIDER_API_KEY` used only by the payout
  code. It holds the sandbox key while building and the live key at launch.
  The existing `PAYMENT_PROVIDER_API_KEY` (live, used by checkout) is untouched.

## Build status (2026-09-28)

Written and dry-run clean, not yet pushed to Xano:
- tables `boost_earning`, `host_payout`
- functions `payout/stripe_request`, `payout/record_sale_earnings`, `payout/pay_recipient`
- tasks `payout/record_earnings` (hourly) and `payout/weekly_transfers` (Mondays 14:00 UTC)

Everything is inert until `PAYOUT_PROVIDER_API_KEY` exists in Xano. Mode safety: a
`sk_test_` key only processes `cs_test_` purchases; the live key only `cs_live_` ones.

Frontend: Payouts card in Settings (`PayoutSetupCard`) using the existing
`stripe_connect_onboarding` / `stripe_connect_status` endpoints.

Deferred to launch (they'd show $0 for live sales while the sandbox key is set):
switching the Revenue number and Referrals tab from gross estimates to the
recorded net earnings in CAD, and the real Paid status.

Known gap: refunds made directly in the Stripe dashboard after a payout aren't
seen (before payout they are, via the charge re-check). Fix: handle
`charge.refunded` in the Stripe webhook to mark the purchase refunded.

## Sandbox test (2026-09-29): passed

Run in FEUDS sandbox with two verified test connected accounts and hidden test
feuds; all test rows deleted afterwards (30 rows). The job logic lives in
`payout/run_record_earnings` and `payout/run_weekly_transfers` so it can be run
on demand with `xano function run`.

| Scenario | Result |
|---|---|
| Host 50% of net (pack $10 → net $13.08 CAD → $6.54) | pass |
| Referrer 5% on the referred host's first revenue feud only | pass |
| Second feud of the same host: no referrer share | pass |
| Host who was never referred: no referrer share | pass (after fix) |
| Re-running the earnings job records nothing twice | pass |
| Refund made in Stripe before payout: earning cancelled at the 7-day check | pass |
| Weekly transfers reach the right accounts with the right amounts | pass ($35.65 host, $3.56 referrer) |
| Feud's remainder paid out to Feud's bank | pass ($30.15) |
| Re-running the weekly job pays nothing twice | pass |
| Refund after payout: clawed back from the next payout | pass after fix ($19.91 − $9.20 = $10.71) |

Bugs found and fixed during the test:
- `referral/first_revenue_feud` crashed when a purchase table had no sale for a feud
  (reading a field of null). This also affected the Referrals tab.
- Xano stores unset int fields as `0`, not null. Clawbacks were never subtracted,
  and every non-referred host's first feud would have created a 5% earning for user 0.

## Display and refunds (2026-09-29)

- `feud/{feud_ref}/stats` and `host_referrals` switch automatically on the payout
  key: with a `sk_live_` key they return recorded earnings (net, CAD, with paid
  amounts and real Paid status via `payout/earnings_summary`); otherwise the old
  gross USD estimate. `stats` keeps `host_revenue_cents` for older frontends.
- Stripe webhook `payment/stripe/webhook` now handles `charge.refunded`:
  `payment/boost_mark_refunded` re-reads the charge from Stripe and marks the
  purchase refunded only on a full refund. The payout job then cancels or claws back.
  A refunded Unlimited Pass stops granting boosts (entitlement needs status "paid");
  boosts already credited from a refunded pack stay in the wallet.

## Live since 2026-09-29 22:46 UTC

`PAYOUT_PROVIDER_API_KEY` is the live key and `PAYOUTS_START_AT` = 1790721961342.
First live run of `payout/run_record_earnings`: mode `cs_live_`, 0 past sales
recorded (as intended). Feud's own Stripe payouts are manual; `charge.refunded`
is enabled on the live destination. First weekly run: Monday 2026-10-05 14:00 UTC.

## Launch checklist

1. Done differently: the only live Stripe destination is `…/api:EJJ0vu-B/provider_webhook`
   (`provider_webhook`), which already receives `charge.refunded`. Its refund branch
   now also calls `payment/boost_mark_refunded`. (`payment/stripe/webhook` has the
   same handling but no live destination points at it.) Owner to confirm
   `charge.refunded` is among the destination's 12 events.
2. Decide whether sales made before launch get paid out (see below).
3. Set Feud's own Stripe payouts to manual.
4. Swap `PAYOUT_PROVIDER_API_KEY` to the live secret key (copied inside Xano from
   `PAYMENT_PROVIDER_API_KEY`) and set `PAYOUTS_START_AT` to the switch time in
   milliseconds, in the same env push; watch the first hourly and weekly runs.

Past sales (decided 2026-09-29): only sales paid on or after `PAYOUTS_START_AT`
earn payouts. With a live key and no `PAYOUTS_START_AT`, the job records nothing.

## Open items for the owner

1. Live Stripe: is there a USD bank account? (Settings → Bank accounts and currencies)
2. Feud's own bank payouts: Stripe's automatic payouts sweep the whole available
   balance to Feud's bank, which would take the hosts' share with it. Proposal:
   switch Feud's payouts to manual, and have the weekly job send hosts their
   transfers first, then pay out the remainder to Feud's bank.
3. Put the sandbox secret key into Xano as `PAYOUT_PROVIDER_API_KEY`
   (in the Xano dashboard, never in chat).
