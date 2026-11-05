# Boost

Optional paid power-ups. **Playing a feud remains free** — Boosts never gate
entry, an attempt, or a leaderboard placement.

Which boosts exist is server data, not code. `boost_type` holds one row per
(game, boost) with its name, description, demo clip, pack size, price, currency
and effect length; `game_library.boost_enabled` is the master switch for the
game. Adding a boost to a game is a data change. Road Hopper and Astray have
rows today.

A player may fire **one boost of each type per attempt** — someone holding both
Road Hopper boosts can spend both in one run, but never two of the same kind.
This rule has no exceptions: it holds for free boosts, bought packs, the combo
and the Unlimited Boost Pass alike.

Boosts are sold three ways: a pack of one kind (`boost_type`), a pack of each
kind at once (`boost_combo`), and an uncapped window across all kinds
(`boost_unlimited_pass`).

## Road Hopper

Ghost and Jet Pack are the two free defaults; the other three are picked in
"Browse more boosts":

| Boost | `boost_key` | Key | Effect | Pack |
|---|---|---|---|---|
| Ghost Boost | `transparent` | Space | The chicken turns translucent and passes through cars, trucks and trees for 5 seconds. | $8.00 |
| Jet Pack Boost | `jetpack` | J | The chicken flies forward on its own at 1.5× the normal step rate for 5 seconds, phasing through everything. Every lane flown over counts toward the 110. | $10.00 |
| Bubble Shield Boost | `shield` | B | A bubble soaks up the next 3 traffic hits (blue → yellow → red, the 3rd pops it). No timer; `duration_ms` 60000 is only a cap. Trees still block. | $7.99 |
| Forward Bounce Boost | `bounce` | N | For 5s, a hit sends the chicken forward to the next grass lane (with no tree in its column) instead of back to the last one. | $7.99 |
| Time Freeze Boost | `freeze` | F | For 5s time stops: traffic holds still and can't hit the chicken, the race clock stops counting, and everything but the chicken drains to grey. The chicken keeps its colour and walks through trees. | $7.99 |

Bubble Shield: a vehicle whose hit was absorbed stays harmless until it has
cleared the chicken, so one car sliding across counts as one hit, not one per
frame, and the car that pops the bubble can't then hit the chicken a frame
later. Forward Bounce builds every lane up to the landing (plus 10 beyond)
before moving the chicken; lanes come from the seeded RNG strictly in order,
so building them early doesn't change the world. Neither of those two makes
the chicken immune to traffic or lets it walk through trees.

Time Freeze (row 14) replaced Quick Feet on 2026-10-30; the `quickfeet` row
(13) is disabled, not deleted, so its ledger history still resolves. It is
Rainbow Racers' freeze plus Ghost's phasing. Frozen wall-clock time is kept in
`frozenMs` and subtracted from both the on-screen timer and the reported
`time_ms`, so a frozen second costs nothing. The grey is done by recolouring
every material outside the chicken (original colour kept in
`material.userData.thawColor`); lanes built mid-freeze are greyed in `addLane`.

The `boost_key` for Ghost Boost is still `transparent` — only the player-facing
name changed (to match Astray's boost of the same effect), not the machine key
the game's own JS switches on. An older Freeze Boost here (traffic stopped
dead, trees still blocked) was retired and its row deleted; Time Freeze reuses
its `freeze` key and its traffic stop.

Packs are bought **before** entering the game, from the registered-player panel
on the feud page (next to Start Attempt). Each boost gets its own card there,
with the description folded behind a chevron so both explainers don't bury the
Start button. Pack size is stated on the buy button ("Get 4 Now — $10.00") and
deliberately not repeated in the description behind the chevron.

During a run the overlay shows one button per boost, each with its balance and
its keyboard shortcut: **Space** for Ghost, **J** for Jet Pack. Each button is
disabled once that boost has been fired this attempt, and there is deliberately
no purchase path inside the game — the run is never interrupted by a checkout
redirect.

The iframe holds focus for the whole run, so the game relays the keypress to
the parent page rather than acting on it; the parent is the only thing that
can spend a boost.

The strip sits at `top: 56px` in the game overlay rather than in the corner,
because the game's own `#timer` is anchored at `top:20px / left:20px` (and
10px / 8px at the mobile breakpoints) and the buttons were covering it.

What that's actually worth: in Road Hopper a car hit doesn't kill you, it calls
`restoreToLastGrassCheckpoint()` while the timer keeps running, and trees just
block the move. So Ghost buys **time**, while Jet Pack buys **distance** —
lanes credited without stepping them.

## Astray

Two boosts, each sold in packs of 4:

| Boost | `boost_key` | Effect | Pack |
|---|---|---|---|
| Ghost Boost | `ghost` | The ball turns transparent and rolls through the maze walls for 5 seconds. | $10.00 |
| Need for Speed Boost | `speed` | The ball moves at 2× its normal speed for 10 seconds. | $8.00 |

Shortcuts: **Space** for Ghost, **S** for Need for Speed. On touch devices the
same two buttons in the overlay strip are tapped instead.

Ghost is implemented by turning the ball's Box2D fixture into a sensor, so
contacts are still reported but produce no collision response. The ball is then
clamped to the maze frame each physics step, which is what keeps "through the
walls" from becoming "off the board" — the one exception is the exit row, where
it may cross the outer wall so a ghosted run can still clear a level. When the
window closes the ball is nudged to the nearest open cell first, otherwise it
would end up welded inside a wall.

Need for Speed scales the steering impulse rather than the velocity. Astray
damps velocity by a fixed factor every step, so top speed is proportional to
the impulse and scaling it by 2 gives exactly 2× speed; the ball's current
velocity is also scaled once on activation so the boost is felt on the press.

## Picks: two boosts at a time

A game can offer more than two boosts, but a player uses **two at a time**,
their *picks*. Until they pick, their two are the game's **free defaults**
(`boost_type.free_default`). On the feud page the panel lists those two, and
"Browse more boosts" (shown only when the game has more) opens a window
listing every boost the game offers; the player picks exactly two.

- **Stored** on `feud_player.boost_loadout` (json array of boost_keys) by
  `POST feud/{feud_id}/player/{player_id}/boost/loadout`. Null means the
  defaults. `functions/feud/boost_loadout_resolve` is the one definition of
  "this player's two": stored picks that are still enabled, or the defaults
  whole if any pick has been switched off.
- **Enforced** on `boost/activate`: a key outside the player's two is refused,
  pass or no pass. The Unlimited Boost Pass lifts the cap on whichever two are
  picked (picks can be swapped freely); it never lifts the two-boost limit.
- **Free boosts.** Registration grants 2 of each *default* only. A boost
  picked for the first time gets a delta-0 `loadout_pick` ledger row, which
  `boost_grant_renewal` treats as an anchor, so its first free 2 arrive 72
  hours after the pick and it renews on the normal cadence after that. The row
  is written only when the boost has never been picked or granted, so swapping
  it out and back in never restarts its clock. The balance endpoint runs the
  renewal on read, so a due grant shows up at once rather than at the next
  six-hourly sweep. It reports `free_grant_at_ms` for a picked boost still
  waiting for its first grant.
- **No single packs.** Boosts are sold only as the combo of the two picks, or
  as the Unlimited Boost Pass.
- **Backward compatible.** `boost/balance` lists only the two unless
  `include_all` is sent, so a frontend that predates picks sees exactly the
  two boosts it can use.

## Rainbow Racers

Five boosts. Need 4 Speed and Time Freeze are the free defaults; the other
three are picked from "Browse more boosts":

| Boost | `boost_key` | Key | Effect |
|---|---|---|---|
| Need 4 Speed Boost | `nitro` | N | 2× top speed for 5 seconds, on autopilot, unicorn glowing white. |
| Time Freeze Boost | `freeze` | F | The world stops for 5 seconds while you keep riding. |
| Golden Touch Boost | `golden` | G | The next gold pad ahead slides into your lane; touching it fires 3× speed on autopilot for 2.5s. Works on the next 2 pads. |
| Rainbow Leap Boost | `leap` | L | A straight 900-unit jump along the unicorn's nose that lands back on the rainbow (worth ~0.6s on a straight, up to ~2.4s across a bend). |
| Rainbow Rails Boost | `rails` | R | For 10s, rails on both edges glance the unicorn back on instead of letting it run onto the grass, and each touch puts it on 2× speed for 1.5s. |

**Golden Touch** (`duration_ms` 30000 is only a cap: the boost ends after the
second pad's burst). After each burst the autopilot keeps driving until the
speed is back near normal, because handed back at 3× a player can't make the
next corner. A pad hit mid-burst is ignored, not spent.

**Rainbow Leap** looks for its landing between 0.6× and 3× the jump distance up
the circuit, and never further away than the jump itself, so a bad aim still
moves you forward and can never fly further than a good one. A leap over the
start/finish line credits the lap at the moment the arc passes the line, so it
never posts a later time than running over it. Pads can't catch the unicorn
for half a second after it lands.

**Rainbow Rails** removes the grass penalty, and touching a rail never costs
speed: the moment of contact puts the unicorn on 2× top speed and holds it
there for 1.5s, and each new touch restarts that surge. The player keeps hand
steering at 2× (unlike Need 4 Speed's autopilot), since the rails stop the
unicorn reaching the grass. It does not protect against pads or rivals.

Measured with a line-following bot (headless, the fixed 60 Hz simulation):
clean 55.0s, Need 4 Speed + Freeze 42.4s, Golden Touch 35.2s, Golden Touch +
Leap 34.9s, all above the 28s anti-cheat floor.

The player-facing name is **Time Freeze Boost**; the `boost_key` stays `freeze`,
which is what the game's JS, the icon map and the shortcut map all switch on.
It was called "Light Year" earlier, and that older name survives in catalogue
copy — see [Renaming a boost](#renaming-a-boost).

Shortcuts: **N** for Need 4 Speed, **F** for Time Freeze. Space also fires the first
boost the player still holds, via the parent's `defaultBoostKey` fallback.
Deliberately not `speed`/`S` like Astray's 2× boost: **S** is Rainbow Racers'
brake, so that key would fire a boost every time a player slowed. `freeze`
reuses the key Road Hopper's retired boost had, which is why the snowflake icon
and the F shortcut were already in the frontend's maps.

The two differ in kind, not degree — `BOOST_EFFECTS` in `game.js` is the one
place that says which is which.

**Nitro** raises `_maxSpeed` and hands steering to an autopilot for the window.
Speed alone was the first cut and it played badly: Nova Mile's hairpin is a
~210-unit radius against a 250-unit full-speed turn radius, so a hand-steered
2× mostly ended in the grass, where the game slows you to a crawl — the boost
was a liability. `autopilotSteer` aims a fixed *time* ahead (so a faster boost
looks further down the track) and `holdRacingLine` eases the car back whenever
it strays past 45% of the half-width, which is the guarantee behind "it never
touches a wall". Player input is ignored for the window, and the boosted car
skips collision resolution, since being bounced off a rival would break the
clean line the boost promises. Verified adversarially: with full left lock held
through the window, the unicorn peaked 24.9 units off the centre line against a
65-unit half-width, and zero frames off the track.

It also turns to light for the window: `glowAmount` drives `_uWhite`, which
mixes the fragment toward white after the grayscale step, so the unicorn reads
as a glowing shape rather than its usual colours. The value pulses between 0.82
and 1.0 — flat 1.0 is a featureless cut-out, and the pulse keeps the silhouette
alive. It is passed per car and only ever for the player's own, so rivals are
never lit by someone else's boost.

**Freeze** leaves speed and steering alone and stops everything else:

- rivals hold position (`updateAiCars` is skipped) and their engines go silent
- the scene renders in grayscale except the player's own unicorn — `_uGray`
  mixes each fragment toward its luminance, set per draw, and `skyForRender`
  desaturates the sky and the fog colour it tints, which are sent from JS
  rather than coming from vertex data
- particles stop spawning, drifting and ageing, so the air holds still too
- **the race clock stops.** `frozenMs` accumulates the frozen wall-clock time
  and `raceElapsedMs` subtracts it, so those 5 seconds cost the player nothing
  and the HUD clock visibly stops (and turns blue) while they ride

That last point is the whole product: freeze sells *free distance*, where nitro
sells speed. It also means a boosted leaderboard time is up to 5 seconds under
what the wall clock saw — deliberate, server-priced, and flagged on the
leaderboard by the same star every boosted run gets.

When either window closes the multiplier drops back to 1, steering returns to
the player, the clock resumes, and the car's existing `BOOST_FALLOFF` path
bleeds off any extra speed the same way the track's own gold pads already do.

Note the anti-cheat floor: `game_library.min_time_ms` is **28000** for this
game, below a two-boost run (a line-following bot finishes Nova Mile in about
39.5s with both boosts, 49.2s clean) rather than below a clean one, or every boosted run
would be rejected as impossible.

## Combo bundle

> **Now the player's two picks.** The combo credits 5 of each of the player's
> two boosts (see [Picks](#picks-two-boosts-at-a-time)), named "<A> + <B>
> Combo" by the balance endpoint. Checkout records the two keys on
> `feud_boost_combo_purchase.boost_keys` and settling credits exactly those;
> purchases from before picks (no keys recorded) credit every enabled boost,
> as described below.

Each game may also offer one **combo**: a single purchase that credits some
quantity of **every** currently-enabled Boost the game has, for a flat price
below the sum of buying each separately. `boost_combo` holds one row per game
(`bundle_size`, `bundle_price_cents`, `currency`, `name`, `description`,
`enabled`) — like `boost_type`, a combo never lists which boost_keys it
includes; "every enabled `boost_type` row for this game" *is* the combo's
contents, so nothing needs updating on the combo row when a boost is added,
removed, or re-enabled.

All three games with boosts currently have one, each priced independently: 5 of
each boost for $9.99 (was $12.99 until 2026-11-05).

Purchasing works the same way as a single boost, just on its own tables and
endpoint so the existing single-boost path stays untouched:

- `POST /payment/boost/combo/checkout` — mirrors
  `400_payment_boost_checkout_POST.xs`, but takes no `boost_key`/`bundles`
  input (a combo purchase is always exactly one unit of the game's one combo)
  and records a `feud_boost_combo_purchase` row instead of
  `feud_boost_purchase`.
- `functions/payment/43_boost_settle_session.xs` looks up
  `feud_boost_purchase` first; if a session has no row there, it falls back to
  `feud_boost_combo_purchase` and, once verified paid, loops every enabled
  `boost_type` row for the combo's game and calls `payment/boost_credit` once
  per row — the same loop-the-catalogue idiom `boost_grant_welcome` and
  `boost_grant_renewal` already use for free grants.
- `401_payment_boost_confirm_POST.xs` and `402_payment_stripe_webhook_POST.xs`
  both check both purchase tables by `provider_session_id` before deciding a
  session is unknown, so a combo checkout confirms and expires the same way a
  single-boost one does.
- `403_..._boost_balance_POST.xs` includes the feud's enabled combo (or
  `null`) alongside the regular `boosts` array, so the buy panel gets pricing
  for both in the one call it already makes.

## Unlimited Boost Pass

The third and last way Boosts are sold. One flat price lifts the balance cap
on **every** enabled Boost the game offers, for a fixed window — 24 hours at
$19.99 on all three games today (was $24.99 until 2026-11-05). `boost_unlimited_pass` holds one row per game
(`duration_hours`, `price_cents`, `currency`, `name`, `description`,
`enabled`); like `boost_type` and `boost_combo` it never lists which
`boost_keys` it covers, because "every enabled `boost_type` row for this game"
*is* its scope.

**The pass lifts the cap and nothing else.** A player holding a live pass
still fires at most one Boost of each kind per attempt, exactly like a player
buying pack by pack. So the pass buys volume across a session — as many
attempts as they can play in the window, each fully boosted — and never a
second boost of the same kind inside one run. That is what keeps it from being
pay-to-win, and it is stated on the buy card itself so nobody discovers it
after paying.

Unlike the other two, settling a pass **credits no wallet at all**. There is
nothing to add up:

- `POST /payment/boost/unlimited/checkout` mirrors the combo endpoint — no
  `boost_key`, no `bundles`, always one unit of the game's one pass — and
  records a `feud_boost_unlimited_purchase` row.
- `functions/payment/43_boost_settle_session.xs` looks up the three purchase
  tables in order (single → combo → unlimited). On a verified-paid pass it
  writes `starts_at`/`expires_at` onto the purchase row instead of calling
  `payment/boost_credit`. Buying a second pass while one is live **stacks**:
  the new window is measured from the existing expiry, so no paid-for hours
  are discarded.
- `functions/payment/39_boost_pass_status.xs` is the single definition of
  "live": a `status = "paid"` row whose `expires_at` is still in the future.
  Both the activate endpoint and the balance endpoint read it, so they cannot
  disagree.
- `404_..._boost_activate_POST.xs` skips the wallet debit entirely while a
  pass is live — the wallet is neither read for permission nor written, so a
  player holding both a pass and packs isn't charged twice for the same run.
  A `feud_boost_ledger` row is still written with `delta: 0`, since "I fired a
  boost and my count didn't move" is exactly the thing support gets asked
  about. Everything else is unchanged: same per-attempt rule, same
  server-owned duration, same activation row, same leaderboard star.
- `401_payment_boost_confirm_POST.xs` and `402_payment_stripe_webhook_POST.xs`
  check all three purchase tables before calling a session unknown. Confirm
  reports `kind` (`boost` / `combo` / `unlimited`) so the client doesn't have
  to infer it from which fields came back populated.
- `403_..._boost_balance_POST.xs` returns `unlimited_pass` (the catalogue row,
  public) and `unlimited` (this player's live window, private — it stays
  inactive for an unauthenticated read rather than leaking whether a given
  player id holds one).

Note that `status = "expired"` on `feud_boost_unlimited_purchase` means the
**checkout session** was abandoned, not that a pass ran out. A pass that
simply lapses keeps `status = "paid"` with `expires_at` in the past — it was
paid for and it was delivered. Timestamps alone decide whether it is live.

In the buy panel the pass renders below both pack options, and a live one
replaces every buy button with a single banner counting down to its expiry —
there is nothing worth selling a player whose cap is already lifted. The
in-game strip shows `∞` where the count badge normally sits.

## Why all three stay on the panel

A single pack is dominated on price — on Road Hopper, $8 + $10 buys the same
4 + 4 the combo sells for $13 — so it is never the option a player weighing all
three should land on. It stays anyway, for two reasons: it is the cheapest
entry point ($8 against $13, which matters for an impulse buy taken seconds
before a run), and its price is what makes the combo read as a saving rather
than as the cost of admission. Delete it and $13 becomes the floor, unanchored.

It also serves the player who wants one kind and not the other — the two boosts
on a game are rarely equally useful (Ghost buys time, Jet Pack buys distance),
and the asymmetric pack prices already say so.

All three are full-width buttons, and all three are only offered to a player
who is actually out of something. A demoted treatment for the single pack (an
orange link inside the 72-hour refill sentence, in place of the button) was
built and reverted — it read as more text on the panel, not less, because the
sentence had to repeat per boost.

## Renaming a boost

A boost's player-facing name is **not in this repo**. Nothing in `src/`,
`apis/`, `functions/` or `tables/` contains it: the frontend renders
`boost.name` from the balance endpoint, and the icon, shortcut and effect maps
all key off `boost_key`, which never changes. A rename is therefore a data
edit in Xano, and it touches more rows than the obvious one, because two of the
three sell copies name the game's boosts in prose:

| Table | Column | Why it holds the name |
|---|---|---|
| `boost_type` | `name` | The boost's own row — the card heading and the in-game button label. |
| `boost_type` | `description` | Host-written copy; may name the boost in its own text. |
| `boost_combo` | `name` | e.g. "Need 4 Speed + Light Year Combo". |
| `boost_combo` | `description` | e.g. "4 Need 4 Speed Boosts and 4 Light Year Boosts in one pack…". |
| `boost_unlimited_pass` | `description` | Names the game's two boosts and restates the per-attempt rule. |

The combo and pass rows never *reference* a `boost_key` — "every enabled
`boost_type` row for this game" is their contents — which is exactly why their
copy goes stale silently when a boost is renamed. There is no join to update
and nothing breaks; the old name simply keeps being displayed.

One in-repo thing does carry a name: `BOOST_EFFECTS[key].label` in each game's
`game.js`, drawn above the race clock while the boost is running (Rainbow
Racers: `TIME FREEZE`). Keep it in step with `boost_type.name` by hand.

### Catalogue rows

The catalogue row is data, not code, so a game offers a pass only once its row
exists. Both games that have boosts have one, seeded to match their combos
(which sit at `sort_order` 2):

| `id` | `game_id` | game | `duration_hours` | `price_cents` | `sort_order` | `enabled` |
|---|---|---|---|---|---|---|
| 1 | 2 | Road Hopper | 24 | 1999 | 3 | true |
| 2 | 1 | Astray | 24 | 1999 | 3 | true |

Both are named `Unlimited Boost Pass` and carry a description naming that
game's two boosts and restating the per-attempt rule.

Tilt Maze and Hexahedral have `game_library.boost_enabled = true` but no
`boost_type` rows, so they deliberately get no pass — there is no cap to lift.
Give them boosts first, then a pass.

## Fairness marker

A yellow star appears next to a player's name on the leaderboard when their
**leaderboard** time (their most recent completed run) was set on a boosted run. It sits immediately right of the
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

## Welcome grant

Every newly registered player receives **two free Boosts of each of the
game's two free defaults** (see [Picks](#picks-two-boosts-at-a-time)). `functions/feud/41_boost_grant_welcome.xs` is called from
both registration paths — `232_feud_feud_id_register_player_POST.xs` (email +
password) and `311_feud_feud_id_player_google_POST.xs` (Google Sign-In, new
registrant branch only) — inside a `try_catch`, so a Boost failure can never
cost a player a successful registration.

The grant is a no-op when the game has `boost_enabled` off or has no enabled
`boost_type` rows, so it is safe to call for every feud regardless of game.
Re-running it grants nothing: it first counts the player's `feud_boost_ledger`
rows with `reason = "welcome_grant"` and exits if any exist. Those credits go
through the normal `payment/boost_credit` path, so they are ledgered like any
other change and show up in support the same way.

## Money flow

1. `POST /payment/boost/checkout` — validates the player session, looks the
   requested `boost_key` up in `boost_type` for this feud's game, and prices
   the purchase **from that row**. It then creates a Stripe Checkout Session
   and records a `pending` `feud_boost_purchase` row. The request carries
   `boost_key` and `bundles` (packs to buy); the row stores `quantity` in
   boosts (`bundles × bundle_size`) and `unit_amount_cents` per **pack**, so
   the settle path credits boosts without knowing about packs.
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

Balances live in `feud_boost_wallet`, one row per (feud, player, `boost_key`),
created on first read. `feud_player.boosts_available` is dead and retained only
so no data is destroyed.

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
tables/41_feud_boost_purchase.xs
tables/42_feud_boost_ledger.xs
tables/43_feud_boost_activation.xs
tables/44_boost_type.xs
tables/45_feud_boost_wallet.xs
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
| `BOOST_DURATION_MS` | Effect length when a `boost_type` row leaves it blank | `5000` |
| `BOOSTS_AVAILABLE` | Platform-wide kill switch. Only `false` / `0` / `no` locks | unlocked |
| `BOOSTS_AVAILABLE_FEUD_IDS` | Comma-separated feud ids unlocked while the platform switch is off, e.g. `43,57` | empty |

`BOOSTS_AVAILABLE` is default-open rather than fail-safe because neither the
Xano CLI nor the Metadata API can write environment variables, so a
default-closed switch could only ever be reopened from the dashboard.

Price, pack size and currency are **not** env vars — they live on the
`boost_type` row, so two games can charge differently.

**2b. Seed the Road Hopper catalogue.** Nothing is purchasable until
`game_library.boost_enabled` is true for Road Hopper and these three
`boost_type` rows exist against its `game_id`:

| `boost_key` | `name` | `bundle_size` | `bundle_price_cents` | `duration_ms` | `sort_order` |
|---|---|---|---|---|---|
| `transparent` | Transparent Boost | 4 | 800 | 5000 | 0 |
| `jetpack` | Jetpack Boost | 4 | 1000 | 5000 | 1 |
| `freeze` | Freeze Boost | 4 | 600 | 7000 | 2 |

Each row also carries a `demo_video` file — the muted gameplay clip the buy
panel loops under the description. Upload it to the row rather than bundling it
with the frontend, so a new boost ships without a deploy. The web copies are
re-encoded small (`-an -vf scale=400:-2,fps=30 -crf 28 -movflags +faststart`,
roughly 200-250 KB each); masters live in `media-src/`, which is gitignored.

Set `enabled = true` on each and confirm the currency — it defaults to USD and
the platform is `.ca`, so decide which one the Stripe account should charge in.
The `boost_key` values are not arbitrary: the game's client code and the
frontend's icon and shortcut maps key off these exact strings.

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
- **The game runs on the player's machine.** Boosts are debited server-side, so
  they can't be obtained for free — but the effects themselves live in client
  JS, like the timer already does. Jet Pack and Skip credit lanes toward the
  110 without the server seeing them, so a player who edits the game in
  devtools doesn't need to buy anything to cheat. Closing that hole means
  server-side run validation, which is a separate piece of work.
