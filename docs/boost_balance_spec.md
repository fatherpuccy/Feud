# Boost Balance — product spec

Status: **final, confirmed by the owner 2026-11-21. Backend live and frontend built (not deployed) 2026-11-21 — see section 6.** Replaces boost combos and Unlimited
Passes with a prepaid USD balance charged per boost use. This is the input for
the Xano Development Planner; it says *what* must be true, not how to build it.
Background on today's system: `docs/boost_feature.md` (boosts, loadout,
combos, passes) and `docs/boost_payouts_plan.md` (host earnings and payouts).

## 1. Summary

A player tops up a balance through Stripe ($5, $10, $20, or any custom amount
from $5 to $200), at any time, adding to whatever is left. Each time they fire
a boost during an attempt, that boost's price comes off the balance. The
balance follows the player into every feud. Free boosts (signup grant + 72h
refill) still exist and are always used before the balance. A player may fire
at most **two different boosts per attempt**, chosen freely during the run.

## 2. Prices (per use, USD)

Stored on each `boost_type` row (new field, e.g. `use_price_cents`) so prices
change without a release. The price charged is the one in force at the moment
of use.

| Game | Boost | `boost_key` | Price |
|---|---|---|---|
| Road Hopper | Jet Pack | `jetpack` | $0.55 |
| Road Hopper | Ghost | `transparent` | $0.55 |
| Road Hopper | Bubble Shield | `shield` | $0.75 |
| Road Hopper | Time Freeze | `freeze` | $0.95 |
| Road Hopper | Forward Bounce | `bounce` | $0.95 |
| Rainbow Racers | Need 4 Speed | `nitro` | $0.55 |
| Rainbow Racers | Time Freeze | `freeze` | $0.55 |
| Rainbow Racers | Rainbow Leap | `leap` | $0.75 |
| Rainbow Racers | Golden Touch | `golden` | $0.95 |
| Rainbow Racers | Rainbow Rails | `rails` | $0.95 |

**Astray is out of scope for now.** It keeps today's behaviour until priced.

## 3. Rules

### 3.1 Per-attempt limit (skill rule)

- At most **2 different boosts** per attempt, **one use of each**.
- No picking beforehand: the loadout picker ("Browse more boosts" → pick 2) is
  removed. Any boost the player can pay for (or has free) is fireable until two
  have been fired; then the rest are unavailable until the next attempt.
- Enforced **server-side at activation** against the attempt's existing
  activations, not only in the UI. Maximum spend per attempt: $1.90.
- Reason (owner's words): otherwise "an attempt will turn into a pushing
  buttons contest and no longer stay skill based."

### 3.2 What pays for a boost, in order

1. A free boost of that kind (signup grant / 72h refill, unchanged rules).
2. A previously bought boost of that kind (from old combos/packs, per feud).
3. A live Unlimited Pass bought before the switch (until it expires).
4. The balance: **free credit first, then paid money** (see 3.5).

If none covers it, activation is refused and nothing is charged.

### 3.3 Charging

- Charged at **activation**, atomically with recording the activation: the
  boost either fires and is charged, or neither happens.
- The balance can never go below $0. Two activations racing must not both
  spend the last cents.
- A failed or rejected activation costs nothing.

### 3.4 Top-ups

- Three suggested amounts, **$5, $10, $20** (USD), plus a **custom amount**
  of the player's choosing, e.g. $15 or $45: whole dollars from a minimum of
  **$5** (below that Stripe's ~$0.30 + 2.9% fee eats too much) up to a cap of
  **$200** per top-up (limits chargeback exposure).
  Stripe Checkout, as today. The amount is validated server-side.
- A player can top up **at any time**, whatever their balance; the top-up is
  **added** to what's left. There is no need to reach $0 first.
- Not possible mid-run (Checkout leaves the page and would end the attempt).
  During a run, an unaffordable boost shows as unavailable with a "top up"
  hint; topping up happens from the feud page between attempts.
- Balance never expires. Not withdrawable, not refundable as cash, not
  transferable. State this at the top-up step.
- Chargeback / dispute on a top-up: **freeze the whole balance** until the
  dispute is resolved.
- Combos and passes are no longer sold. Everything already bought is honoured
  (3.2).

### 3.5 Paid money vs free credit

The balance has two parts, tracked separately:

- **Paid**: from top-ups. The top-up itself earns the host their share (3.7).
- **Free credit**: referral rewards. Spending it earns **no one** a payout and
  must never count as revenue (same principle as `provider: "comp"` rows).

Free credit is spent before paid money.

### 3.6 One balance across feuds, and proving ownership

- Players are rows per feud (`feud_player`), not site accounts. The balance is
  shared by all player rows with the **same email** (case-insensitive).
  Different emails = different balances (accepted).
- Email verification is **not** required (owner's decision for now). Instead,
  a balance only becomes usable from a new feud after the player **enters the
  password of the player account in the feud where they topped up**. Until
  then, the new feud's player sees no balance.
- Once proven, that feud's player row stays linked; no re-proof each time.
- Players registered with Google (no password): prove with the **same Google
  account** instead.

### 3.7 Host earnings

**Changed 2026-12-16 (owner's decision): hosts earn at payment, not at use.**

- When a player tops up, the host of the feud **where they topped up** earns
  **60% of the top-up's net** (after Stripe's fee, in the settlement currency,
  CAD). Referred-host first-feud split (60 / 35 Feud / 5 referrer) applies; a
  top-up counts as a sale for `referral/first_revenue_feud`.
- Recorded right after the top-up is credited (`balance/settle_topup` →
  `balance/record_topup_earnings`, `purchase_kind: "topup"`). The hourly job
  (`balance/record_use_earnings`) records any it missed, e.g. when Stripe had
  not settled the charge yet.
- Boost uses earn nothing more: if the player spends that usage in another
  feud, that feud's host gets nothing from it. Open `boost_balance_spend`
  slices are just marked done.
- A refunded top-up, or a dispute lost, cancels the earnings (or claws them
  back if already paid). A disputed top-up waits until the dispute closes.
- Payout mechanics (weekly, 7-day hold from payment, Stripe Connect) are
  unchanged. Because the host's share is recorded at payment, the weekly
  sweep of Feud's own remainder holds it back.

Before 2026-12-16 the host of the feud where a boost was **used** earned 60%
of that use's net; unspent balance earned no one anything, and the weekly
sweep did not hold it back. No "use" earnings were ever recorded.

### 3.8 Player referrals

Same codes and same-feud scope as today; only the rewards change, and both are
**free credit** (3.5):

- **First top-up:** the referrer gets **50% of the referred player's first
  top-up** ($5 on a $10 top-up). Once per referred player.
- **Every 10 sign-ups** with the referrer's code: **$5 credit**, once per
  milestone (keep the unique-index protection against double payment).
- **Self-referral guard:** no first-top-up reward when the referred player's
  top-up card is the same card the referrer has paid with (Stripe card
  fingerprint). Silent to honest players.
- Reward hooks stay non-fatal: a reward failure must never fail a top-up.

## 4. Player-facing changes

- Feud page: balance shown with a top-up button, always available (not only
  at $0): $5 / $10 / $20 plus a custom amount ($5–$200); boost panel
  lists every boost with its **per-use price** and how many free ones are left.
- In-game buttons: show the per-use price; grey out once two boosts were fired
  in the attempt, or when unaffordable.
- Loadout picker removed. Combo and pass offers removed.

## 5. Out of scope

Astray pricing; required email verification; merging balances across
different emails; topping up during a run.

## 6. As built (2026-11-21)

Decisions made while building, beyond sections 1–5:

- **Pay order is pass → free/bought → balance.** A live pass pays first so a
  pass holder's free boosts aren't used up while the pass covers them.
- **Live passes keep their own rule** (every boost, one of each per attempt)
  until they expire; that is what they were sold as. Everyone else: 2 boosts.
- **Lost dispute:** the top-up's unspent part comes off the balance and the
  balance stays frozen for manual review. A won dispute unfreezes it.
- **Space bar** only fires a free (or pass-covered) boost, never a paid one.
- **Milestone $5 credit** is behind the Xano env var `BOOST_BALANCE_LIVE`
  ("1" = on). Until set, milestones still pay 5 of every boost. Turn it on
  when the new feud page is deployed.
- **Combo and pass checkouts still work server-side**; the new page no longer
  offers them. Disable the `boost_combo` / `boost_unlimited_pass` rows to stop
  old cached pages selling them.

Backend pieces (Xano): tables `boost_balance_account`, `_txn`, `_topup`,
`_spend`, `_link`; `boost_type.use_price_cents`; `boost_earning.purchase_kind`
"use". Functions in `balance/` (apply, spend, player_account, ensure_account,
settle_topup, referral_reward_on_topup, topup_payment_event,
record_use_earnings). Endpoints `payment/boost/topup/checkout`,
`payment/boost/topup/confirm`, `feud/{id}/player/{id}/boost/balance_link`;
changed: `boost/activate`, `boost/balance`, `provider_webhook`,
`payout/run_record_earnings`, `referral/first_revenue_feud`,
`referral/player_reward_on_milestone`. Admin-only test helpers
`balance/zz_*` (not endpoints; the CLI can't delete functions).
- **Free boosts cut to 1 (2026-11-21, owner's request, live):** sign-up now
  grants 1 of every boost, and the 72-hour refill tops an empty boost up to
  1 (both were 2). Players already holding 2 keep them; the refill only acts
  at 0. Changed in `feud/boost_grant_welcome` and `feud/boost_grant_renewal`.
- **Free boosts replaced by free usage (2026-11-22, owner's request, live):**
  every person (email) gets $5 of free usage when they first register, then
  another $5 every 72 hours, stacking. It's free credit (spent before paid
  money, no host payout). The grant lands when the player registers or next
  opens the boost panel after their 72 hours (`balance/free_grant_due`), so
  someone away for a month gets one $5 on return, not ten. Free boosts are no
  longer granted or refilled (`feud/boost_grant_welcome` and
  `feud/boost_grant_renewal` are retired no-ops); boosts players already hold
  are kept and still used first. Email verification at sign-up is now
  required (`register_player`), so each free $5 needs a real inbox.
