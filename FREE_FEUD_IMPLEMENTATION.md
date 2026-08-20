# Eliminate Paid Feuds — Make Platform 100% Free

> **Goal**: Remove all payment, checkout, payout, referral, and attempt-purchase infrastructure. Every feud behaves like today's "free feuds." Roughly 50 files touched across backend (XanoScript) and frontend (React).

---

## Phase 1 — Delete Backend Payment APIs & Functions

- [x] **1.1** Delete all files in `apis/payment/`:
  - `36_payment_checkout_POST.xs`
  - `42_stripe_webhook_POST.xs`
  - `45_payment_status_GET.xs`
  - `48_finalize_game_prizes_POST.xs`
  - `84_stripe_connect_onboarding_POST.xs`
  - `85_stripe_connect_status_GET.xs`
  - `273_payout_setup_validate_POST.xs`
  - `274_seller_payout_status_GET.xs`
  - `275_seller_payout_setup_POST.xs`
  - `276_seller_payout_methods_GET.xs`
  - `277_provider_webhook_POST.xs`
  - `api_group.xs`

- [x] **1.2** Delete all files in `functions/payment/`:
  - `10_release_feud_payout.xs`
  - `11_refund_feud_payments.xs`
  - `30_normalize_currency.xs`
  - `40_release_feud_payout_to_platform.xs`
  - `41_povider_upsert_consumer.xs`
  - `42_povider_validate_payout_destination.xs`
  - `43_provider_upsert_consumer.xs`
  - `44_provider_validate_payout_destination.xs`

---

## Phase 2 — Delete Referral & Retry-Purchase Backend Endpoints

- [x] **2.1** Delete referral CRUD endpoints from `apis/feud_gaming_platform/`:
  - `9_referral_referral_id_DELETE.xs`
  - `12_referral_referral_id_GET.xs`
  - `13_referral_GET.xs`
  - `14_referral_POST.xs`
  - `15_referral_referral_id_PATCH.xs`
  - `118_feud_feud_ref_validate_referral_POST.xs`

- [x] **2.2** Delete use-retry endpoints from `apis/feud_gaming_platform/`:
  - `241_use_retry_POST.xs`
  - `245_feud_feud_id_player_player_id_use_retry_POST.xs`

- [x] **2.3** Delete retry grants CRUD from `apis/feud_gaming_platform/`:
  - `50_retry_grants_retry_grants_id_DELETE.xs`
  - `51_retry_grants_retry_grants_id_GET.xs`
  - `52_retry_grants_GET.xs`
  - `53_retry_grants_POST.xs`
  - `54_retry_grants_retry_grants_id_PATCH.xs`

- [x] **2.4** Delete platform revenue CRUD from `apis/feud_gaming_platform/`:
  - `55_platform_revenue_platform_revenue_id_DELETE.xs`
  - `56_platform_revenue_platform_revenue_id_GET.xs`
  - `57_platform_revenue_GET.xs`
  - `58_platform_revenue_POST.xs`
  - `59_platform_revenue_platform_revenue_id_PATCH.xs`

---

## Phase 3 — Simplify Core Feud Backend Logic

- [x] **3.1** `functions/feud/1_create_feud.xs` — Remove `is_free` input, `entry_fee_amount`, `entry_fee_currency`, `normalize_currency` call, JPY precondition, `platform_fee_percent`, `revenue_*` fields from `db.add feud`; always create feud as free

- [x] **3.2** `functions/feud/2_join_feud.xs` — Remove `is_free` conditional; always set entry status `"paid"` immediately

- [x] **3.3** `functions/feud/4_resolve_winner.xs` — Remove `release_feud_payout` function calls

- [x] **3.4** `functions/feud/5_cancel_feud.xs` — Remove `refund_feud_payments` function call

- [x] **3.5** `functions/feud/12_update_feud.xs` — Remove `entry_fee_amount` / `entry_fee_currency` update logic

- [x] **3.6** `functions/feud/39_build_marketplace_item.xs` — Remove `buy_attempt_price`, `entry_fee_amount`, `entry_fee_currency` fields

- [x] **3.7** `apis/feud_gaming_platform/70_feud_POST.xs` — Remove `is_free` and `entry_fee_*` inputs

- [x] **3.8** `apis/feud_gaming_platform/107_feud_feud_ref_PATCH.xs` — Remove `entry_fee_amount` and `entry_fee_currency` update inputs

- [x] **3.9** `apis/feud_gaming_platform/109_feud_feud_ref_join_POST.xs` — Remove `is_free` conditional; always set status `"paid"`

- [x] **3.10** `apis/feud_gaming_platform/111_feud_feud_ref_resolve_winner_POST.xs` — Remove `is_free` routing; always use free winner email path (`send_seller_winner_selected_free`)

- [x] **3.11** `apis/feud_gaming_platform/232_feud_feud_id_register_player_POST.xs` — Remove `referrer_code_used`, referral lookup/creation, `attempts_available` logic

- [x] **3.12** `apis/feud_gaming_platform/268_feuds_marketplace_GET.xs` — Remove `entry_fee_amount` sort/filter logic

- [x] **3.13** `apis/feud_gaming_platform/270_feuds_marketplace_sections_GET.xs` — Remove fee-based section logic if present

---

## Phase 4 — Simplify Backend Table Schemas

- [x] **4.1** Delete `tables/16_feud_payment.xs`

- [x] **4.2** Delete `tables/17_feud_payout.xs`

- [x] **4.3** Delete `tables/3_referral.xs`

- [x] **4.4** Delete `tables/9_platform_revenue.xs`

- [x] **4.5** `tables/13_feud.xs` — Remove fields: `is_free`, `entry_fee_amount`, `entry_fee_currency`, `revenue_amount`, `revenue_currency`, `platform_fee_percent`

- [x] **4.6** `tables/14_feud_entry.xs` — Remove `"pending_payment"` and `"refunded"` from status enum; keep `"paid"` / `"cancelled"`

- [x] **4.7** `tables/20_feud_player.xs` — Remove fields: `referral_code`, `referrer_code_used`, `attempts_available`

---

## Phase 5 — Delete Frontend Payment Components & Services

- [x] **5.1** Delete `src/components/FeudCheckoutModal.jsx`

- [x] **5.2** Delete `src/components/PayoutStatusBanner.jsx`

- [x] **5.3** Delete `src/pages/PayoutSetup.jsx`

- [x] **5.4** Delete `src/api/paymentService.js`

- [x] **5.5** Delete `src/lib/payoutSetup.js`

- [x] **5.6** Delete `src/lib/__tests__/payoutSetup.test.js`

---

## Phase 6 — Simplify Frontend Pages

- [x] **6.1** `src/pages/FeudPublic.jsx`:
  - Remove: `checkoutOpen`/`setCheckoutOpen` state, `attemptsAvailable`, `consumingAttempt`, `FeudCheckoutModal` import & usage, `formatMoney` import, all `is_free` conditionals (adopt free path universally)
  - Remove: "Buy Attempt" button, "Free Trial" button, referral code display block, `?payment_status=success` query param handling & "Attempt purchased!" notice, entry fee price display
  - Keep: Start Attempt button (always enabled unless session expired), Log Out, best time, leaderboard

- [x] **6.2** `src/pages/CreateFeud.jsx`:
  - Remove : entire entry fee form step, `isFreeFeud` toggle, `entryFee`/`entryFeeCurrency`/`isFreeFeud` states, `parseEntryFeeValue()`, `payoutConnected` check, `getSellerPayoutStatus` call, `payoutSetup` import, `money.js` imports

- [x] **6.3** `src/pages/FeudMarketplace.jsx`:
  - Remove: `formatMoney` price display from feud cards, `entry_fee` normalization

- [x] **6.4** `src/pages/Winners.jsx`:
  - Remove: `entry_fee_amount` / `revenue_amount` display, `formatMoney` calls, `is_free` guard on Send Order button (see Considerations)

- [x] **6.5** `src/pages/Profile.jsx`:
  - Remove: revenue analytics section, `PayoutStatusBanner` import & usage, `entry_fee_amount`/`revenue_amount` references, `formatMoney` for fees, payout-related computed values

- [x] **6.6** `src/pages/PublicHostProfile.jsx`:
  - Remove: local `formatMoney` function, `priceLabel` derived value, price display in `FeudCard`

- [x] **6.7** `src/App.js`:
  - Remove: `PayoutSetup` import & `<Route>`, `payoutSetup` lib import, `missingPayoutSetupCount`, `payoutSetupRoute`, sidebar payout badge/count

---

## Phase 7 — Delete Utility Libraries

*(Do last — after all import references above are removed)*

- [x] **7.1** Delete `src/lib/money.js` — verify no remaining imports first

---

## Verification

- [x] **V1** `npm run build` — zero errors ✅ (Compiled successfully, no warnings)
- [ ] **V2** Push all XanoScript changes via Xano CLI — no push errors
- [ ] **V3** Create a feud — no entry fee step, no payout setup gate
- [ ] **V4** Register as player — no referral code prompt
- [ ] **V5** Play feud — Start Attempt always active; no checkout modal triggered
- [ ] **V6** Resolve winner — no payout released; free-feud winner email sent
- [ ] **V7** Cancel feud — no refund triggered
- [ ] **V8** Confirm `/settings/payout` route is gone from the app
- [ ] **V9** Confirm `feud_payment`, `feud_payout`, `referral`, `platform_revenue` tables are removed in Xano dashboard (schema files already deleted locally)

---

## Considerations

1. **Winners  page — Send Order button**: Currently hidden for free feuds. With all feuds free it stays permanently hidden. Confirm: do sellers still need to ship physical prizes to winners? If yes, remove the `is_free` guard so the button shows for all feuds.

2. **Data migration**: Existing paid feuds in the DB have `feud_payment` records, `attempts_available > 0`, etc. Removing schema fields in Xano makes them inaccessible but does not delete the rows. Archive or clean historical payment records before removing the tables.

3. **Winner email function naming**: `functions/email/30_send_seller_winner_selected_free.xs` was created for free feuds. With all feuds free, consider renaming it to `send_seller_winner_selected.xs` and deleting the old paid-feud version for clarity.

---

## File Inventory

### Deleted Files

#### Backend — Payment APIs (`apis/payment/`)
- `apis/payment/36_payment_checkout_POST.xs`
- `apis/payment/42_stripe_webhook_POST.xs`
- `apis/payment/45_payment_status_GET.xs`
- `apis/payment/48_finalize_game_prizes_POST.xs`
- `apis/payment/84_stripe_connect_onboarding_POST.xs`
- `apis/payment/85_stripe_connect_status_GET.xs`
- `apis/payment/273_payout_setup_validate_POST.xs`
- `apis/payment/274_seller_payout_status_GET.xs`
- `apis/payment/275_seller_payout_setup_POST.xs`
- `apis/payment/276_seller_payout_methods_GET.xs`
- `apis/payment/277_provider_webhook_POST.xs`
- `apis/payment/api_group.xs`

#### Backend — Payment Functions (`functions/payment/`)
- `functions/payment/10_release_feud_payout.xs`
- `functions/payment/11_refund_feud_payments.xs`
- `functions/payment/30_normalize_currency.xs`
- `functions/payment/40_release_feud_payout_to_platform.xs`
- `functions/payment/41_povider_upsert_consumer.xs`
- `functions/payment/42_povider_validate_payout_destination.xs`
- `functions/payment/43_provider_upsert_consumer.xs`
- `functions/payment/44_provider_validate_payout_destination.xs`

#### Backend — Referral & Retry APIs (`apis/feud_gaming_platform/`)
- `apis/feud_gaming_platform/9_referral_referral_id_DELETE.xs`
- `apis/feud_gaming_platform/12_referral_referral_id_GET.xs`
- `apis/feud_gaming_platform/13_referral_GET.xs`
- `apis/feud_gaming_platform/14_referral_POST.xs`
- `apis/feud_gaming_platform/15_referral_referral_id_PATCH.xs`
- `apis/feud_gaming_platform/50_retry_grants_retry_grants_id_DELETE.xs`
- `apis/feud_gaming_platform/51_retry_grants_retry_grants_id_GET.xs`
- `apis/feud_gaming_platform/52_retry_grants_GET.xs`
- `apis/feud_gaming_platform/53_retry_grants_POST.xs`
- `apis/feud_gaming_platform/54_retry_grants_retry_grants_id_PATCH.xs`
- `apis/feud_gaming_platform/55_platform_revenue_platform_revenue_id_DELETE.xs`
- `apis/feud_gaming_platform/56_platform_revenue_platform_revenue_id_GET.xs`
- `apis/feud_gaming_platform/57_platform_revenue_GET.xs`
- `apis/feud_gaming_platform/58_platform_revenue_POST.xs`
- `apis/feud_gaming_platform/59_platform_revenue_platform_revenue_id_PATCH.xs`
- `apis/feud_gaming_platform/118_feud_feud_ref_validate_referral_POST.xs`
- `apis/feud_gaming_platform/241_use_retry_POST.xs`
- `apis/feud_gaming_platform/245_feud_feud_id_player_player_id_use_retry_POST.xs`

#### Backend — Table Schema Files (deleted locally; also drop in Xano dashboard)
- `tables/16_feud_payment.xs`
- `tables/17_feud_payout.xs`
- `tables/3_referral.xs`
- `tables/9_platform_revenue.xs`

#### Frontend — Components & Pages
- `src/components/FeudCheckoutModal.jsx`
- `src/components/PayoutStatusBanner.jsx`
- `src/pages/PayoutSetup.jsx`
- `src/api/paymentService.js`
- `src/lib/payoutSetup.js`
- `src/lib/__tests__/payoutSetup.test.js`
- `src/lib/money.js`
- `src/lib/__tests__/money.test.js`

---

### Edited Table Schema Files (columns removed — also apply in Xano dashboard)

| File | Columns Removed |
|---|---|
| `tables/13_feud.xs` | `is_free`, `entry_fee_amount`, `entry_fee_currency`, `revenue_amount`, `revenue_currency`, `platform_fee_percent` |
| `tables/14_feud_entry.xs` | `"pending_payment"` and `"refunded"` enum values from `status` field |
| `tables/20_feud_player.xs` | `referral_code`, `referrer_code_used`, `attempts_available` |

---

### Edited Backend XanoScript Files

| File | Change |
|---|---|
| `functions/feud/1_create_feud.xs` | Removed `is_free`, `entry_fee_*`, `platform_fee_percent`, `revenue_*` |
| `functions/feud/2_join_feud.xs` | Always sets entry status `"paid"` immediately |
| `functions/feud/4_resolve_winner.xs` | Removed `release_feud_payout` calls |
| `functions/feud/5_cancel_feud.xs` | Removed `refund_feud_payments` call |
| `functions/feud/12_update_feud.xs` | Removed `entry_fee_amount`/`entry_fee_currency` update logic |
| `functions/feud/39_build_marketplace_item.xs` | Removed `buy_attempt_price`, `entry_fee_*` fields |
| `apis/feud_gaming_platform/70_feud_POST.xs` | Removed `is_free`, `entry_fee_*` inputs |
| `apis/feud_gaming_platform/107_feud_feud_ref_PATCH.xs` | Removed `entry_fee_*` inputs |
| `apis/feud_gaming_platform/109_feud_feud_ref_join_POST.xs` | Always sets status `"paid"` |
| `apis/feud_gaming_platform/111_feud_feud_ref_resolve_winner_POST.xs` | Always uses free winner email path |
| `apis/feud_gaming_platform/232_feud_feud_id_register_player_POST.xs` | Removed referral, `attempts_available` logic |
| `apis/feud_gaming_platform/268_feuds_marketplace_GET.xs` | Removed `entry_fee_amount` sort/filter |
| `apis/feud_gaming_platform/270_feuds_marketplace_sections_GET.xs` | Removed fee-based section logic |

---

### Edited Frontend Files

| File | Change |
|---|---|
| `src/pages/FeudPublic.jsx` | Removed checkout modal, buy/retry attempt UI, referral code, `is_free` conditionals, `formatMoney` |
| `src/pages/CreateFeud.jsx` | Removed entry fee step, `isFreeFeud` toggle, payout gate, `money.js` imports |
| `src/pages/FeudMarketplace.jsx` | Removed price display, price filters, wallet/attempt personal cards, low-cost section |
| `src/pages/Winners.jsx` | Removed `entry_fee`/`revenue_amount` display, `is_free` guard on Send Order |
| `src/pages/Profile.jsx` | Removed revenue analytics, `PayoutStatusBanner`, payout computed values |
| `src/pages/PublicHostProfile.jsx` | Removed local `formatMoney`, `priceLabel`, price display in feud cards |
| `src/pages/Settings.jsx` | Remved `PayoutStatusBanner` import and usage |
| `src/App.js` | Removed `PayoutSetup` route, payout sidebar link, `missingPayoutSetupCount` |
| `src/pages/Admin/AdminResolveToPlatform.jsx` | Removed `formatMoney` import; `total_fund` now plain numeric |
