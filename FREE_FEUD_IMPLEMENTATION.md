# Free Feud Implementation Checklist

---

## Phase 1 — Database Schema

- [x] **1.1** Add `bool is_free?=false` to `tables/13_feud.xs` inside the `schema {}` block (alongside `entry_fee_amount`)
- [x] **1.2** Push the table change to Xano via CLI (`xano workspace push`)

> The feud GET endpoint (`68_feud_GET.xs`) already returns all feud table fields, so `is_free` flows to the frontend with no GET endpoint changes needed.

---

## Phase 2 — Create Feud API (Backend)

- [x] **2.1** In `apis/feud_gaming_platform/70_feud_POST.xs` — add `is_free: bool?=false` to input params and pass it to the `create_feud` function call
- [x] **2.2** In the `create_feud` function (`functions/feud/1_create_feud.xs`) — persist `is_free` to DB; when `is_free = true`, skip or relax entry fee validation

---

## Phase 3 — Join Feud (Backend)

- [x] **3.1** In `functions/feud/2_join_feud.xs` — after the `db.add feud_entry` call that sets `status: "pending_payment"`, add a conditional: if `feud.is_free == true`, immediately `db.edit feud_entry` to set `status = "paid"`
- [x] **3.2** In `apis/feud_gaming_platform/232_feud_feud_id_register_player_POST.xs` — wrap the referrer lookup (`db.query feud_player`) and `db.add referral` block inside `if ($feud.is_free != true)` — referral code is completely ignored for free feuds

> This is the key unlock — `submit_attempt.xs` checks `status == "paid"` and `resolve_winner.xs` queries `WHERE status = "paid"`, so both work with free feuds automatically and with no further changes.

---

## Phase 4 — Attempt Consumption & Referral Bonus Guard (Backend)

- [x] **4.1** In `apis/feud_gaming_platform/241_use_retry_POST.xs` — fetch the feud record; if `feud.is_free == true`, skip the `precondition (attempts_available > 0)` check and skip the `db.edit` decrement entirely
- [x] **4.2** In `apis/feud_gaming_platform/245_feud_feud_id_player_player_id_use_retry_POST.xs` — apply the same bypass (skip precondition and decrement when `feud.is_free == true`)
- [x] **4.3** In `apis/payment/277_provider_webhook_POST.xs` — fetch feud before referral block and add `$feud_for_referral_check.is_free != true` guard to the referral bonus `conditional`; skipped entirely for free feuds

---

## Phase 5 — Winner Resolution Emails (Backend)

- [x] **5.1** In `apis/feud_gaming_platform/111_feud_feud_ref_resolve_winner_POST.xs` — replace the seller email enqueue with a `conditional`: paid feuds queue `send_seller_winner_selected` (ship the item); free feuds queue `send_seller_winner_selected_free` (winner selected, no shipping required). New email function created at `functions/email/30_send_seller_winner_selected_free.xs`
- [x] **5.2** In `functions/email/23_send_notify_winners.xs` — replaced the single `$htmlbody`/`$textbody` vars with a `conditional` that sets a free-feud-specific template (congratulations only, no shipping/delivery language) when `feud.is_free == true`, and the original template otherwise

---

## Phase 6 — Block Payment & Order Endpoints (Backend)

- [x] **6.1** ~~In `apis/payment/36_payment_checkout_POST.xs`~~ — **N/A**: the "Buy Attempt" button is hidden in the frontend for free feuds (Phase 8.4), so the checkout endpoint is never reachable. No backend change needed.
- [x] **6.2** ~~In `apis/orders/166_orders_create_from_feud_end_POST.xs`~~ — **N/A**: the "Send order" button is hidden in the frontend for free feuds (Phase 9.1), so the order creation endpoint is never reachable. No backend change needed.

> All backend phases complete. Moving to frontend.

---

## Phase 7 — Create Feud Frontend

- [x] **7.1** In `src/pages/CreateFeud.jsx` — add `const [isFreeFeud, setIsFreeFeud] = useState(false)` state variable
- [x] **7.2** In Step 2 (Schedule & Entry Fee) — add a toggle or checkbox labeled **"Free Feud — no purchase required to play"** that sets `isFreeFeud`
- [x] **7.3** When `isFreeFeud = true` — hide the entry fee input field and currency selector
- [x] **7.4** In the `feudCreate(...)` API call payload — add `is_free: isFreeFeud`; omit `entry_fee_amount` and `entry_fee_currency` from the payload when `isFreeFeud = true`
- [x] **7.5** Verify the Free Feud toggle is clearly labeled and placed logically within the Step 2 form layout

---

## Phase 8 — Feud Detail Page Frontend

- [x] **8.1** In `src/pages/FeudPublic.jsx` — where entry fee is displayed (~L3265), render `"Free"` instead of `formatMoney(feud.entry_fee_amount, feud.entry_fee_currency)` when `feud.is_free == true`
- [x] **8.2** Wrap the **Attempts available count** display in `{!feud.is_free && <p>Attempts available: {attemptsAvailable}</p>}`
- [x] **8.3** On the **Start Attempt button** — remove `attemptsAvailable <= 0` from the `disabled` condition when `feud.is_free == true` (button is always enabled)
- [x] **8.4** Wrap the **Buy Attempt button** in `{!feud.is_free && <button ...>Buy Attempt</button>}`
- [x] **8.5** Wrap the **Free Trial button** in `{!feud.is_free && <button ...>Free Trial</button>}`
- [x] **8.6** Inside the **game result modal (isTestRun branch)** — hide the attempts count display and the "Buy Attempt" button when `feud.is_free == true`
- [x] **8.7** In the registered status panel — wrap the **"Your Referral Code"** block (displays `registrationSummary.referral_code_self` and the "Refer friends to earn free attempts / Learn More" link) with `{!feud.is_free && ...}` — hide it entirely for free feuds since referrals earn attempts which are irrelevant here
- [x] **8.8** In the registration form (new player sign-up panel) — wrap the **referral code input field** with `{!feud.is_free && ...}` so players registering on a free feud cannot enter a referral code at all

---

## Phase 9 — Winners Page Frontend

- [x] **9.1** In `src/pages/Winners.jsx` — in the `isSeller && hasWinner` block, add `&& !feud.is_free` to hide (not just disable) the **"Send order"** button entirely for free feuds
- [x] **9.2** Verify `feud.is_free` is available in the data already fetched by this page (or add it to the fetch if not)

---

## Phase 10 — Feud Listing Page Frontend

- [x] **10.1** In `src/pages/FeudMarketplace.jsx` (or the Card component it uses) — where `formatMoney(item.buy, item.currency)` renders the entry price, render a **"Free"** badge/label instead when `item.is_free == true`
- [x] **10.2** Confirm whether the price display is inline in `FeudMarketplace.jsx` or inside a shared Card component, and apply the change in the correct file

---

## Verification Checklist

- [x] **V1** Create a Free Feud via the creation flow → `is_free = true` persisted in DB, entry fee input hidden in form
- [x] **V2** Register as a player on a Free Feud → `feud_entry.status = "paid"` set immediately (verify in Xano DB)
- [x] **V3** Click Start Attempt with 0 attempts_available → attempt session starts without error
- [x] **V4** Complete a game on a Free Feud → attempt recorded in `feud_attempt`, leaderboard updates
- [x] **V5** Resolve winner on a Free Feud → winner record created, winner notification email sent (no shipping language), seller payout email NOT sent
- [x] **V6** Call `/payment/checkout` for a free feud → API returns error, blocked
- [x] **V7** Call `/orders/create_from_feud_end` for a free feud → API returns error, blocked
- [x] **V8** Winners page → "Send order" button is absent for free feuds
- [x] **V9** Register on a Free Feud → referral code input is not shown in the registration form; referral code display is absent from the registered panel
- [x] **V10** Register on a Free Feud with a referral code (via direct API call) → referrer's `attempts_available` is NOT incremented
- [x] **V11** Run a full end-to-end flow on a **paid Feud** → referral code input, referral code display, and referral bonus logic all work exactly as before; confirm all existing logic is completely unchanged

---

## Notes

- Free entries use `status = "paid"` immediately on join — semantically "eligible to play" rather than "payment received." No new enum value needed; existing `submit_attempt` and `resolve_winner` logic work without modification.
- Emails 24–28 (shipping, confirm-receipt ×3, payout-released) are suppressed by blocking order creation in step 6.2 — no changes needed in any of those email function files.
- The seller winner email (function 22) is skipped entirely for free feuds. No action is required from the seller on a free feud.
- The referral system is fully disabled for free feuds only: the referral code input is hidden in the registration form, the referral code display is hidden in the registered panel, referral codes are not processed on join, and the referral bonus credit in the payment webhook is skipped. Paid feuds retain the referral system exactly as-is.
