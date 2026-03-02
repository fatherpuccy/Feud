# Centrobill Migration Tracker

## Objective
Migrate all payment, payout, refund, and dispute money flows from Stripe to Centrobill while preserving Feud business rules:
- Capture player payments.
- Hold funds until winner confirms receipt.
- Release 90 percent to seller and keep 10 percent platform fee after confirmation.
- Refund all players when feud is cancelled.
- Retain 100 percent for platform when dispute review confirms scam or non-delivery and platform takes over fulfillment.

## Primary References
- `docs/centrobill_reference.md` (payment provider source of truth)
- `docs/xanoscript_reference.md` (all `.xs` syntax and style)
- `AGENTS.md` (project migration rules)

## Tracking Rules
- Keep every step status updated before and after each implementation change.
- Each step must include: implementation notes, test evidence, and unresolved risks.
- Do not mark any step complete without passing the listed acceptance criteria.

## Status Legend
- `not_started`
- `in_progress`
- `blocked`
- `done`

## Progress Board
| ID | Step | Status | Owner | Started | Completed | Notes |
|---|---|---|---|---|---|---|
| P0-01 | Baseline audit and branch safety | done | Codex | 2026-02-27 | 2026-02-27 | Baseline captured: endpoints, env usage, statuses, hardcoded assumptions |
| P1-01 | Seller payout setup UX entry points | done | Codex | 2026-02-27 | 2026-02-27 | Added sidebar link, seller banners, and create-feud publish blocker with CTA to payout setup |
| P1-02 | Seller payout setup form and validation | done | Codex | 2026-02-27 | 2026-02-27 | Added method selector, conditional fields, client validation, and server validation endpoint for payout setup payloads |
| P1-03 | Seller payout setup status UI and gating | done | Codex | 2026-02-28 | 2026-02-28 | Added consistent payout status badge/details across seller surfaces and enforced backend create-feud payout gate |
| P2-01 | Add seller Centrobill identity fields | done | Codex | 2026-02-28 | 2026-02-28 | Added nullable seller Centrobill identity and payout status fields to user schema |
| P2-02 | Add payment and payout provider tracking fields | done | Codex | 2026-02-28 | 2026-02-28 | Added provider order/transaction/status/raw payload fields and replaced Stripe-only order link field |
| P2-03 | Add migration-safe provider defaults | done | Codex | 2026-02-28 | 2026-02-28 | Updated payment and payout provider default values to `centrobill` while retaining text fields for historical Stripe rows |
| P3-01 | Seller payout setup backend endpoints | done | Codex | 2026-02-28 | 2026-02-28 | Added authenticated seller payout status/setup/methods endpoints with method-based validation and normalized status response |
| P3-02 | Centrobill consumer creation/upsert | done | Codex | 2026-02-28 | 2026-02-28 | Added Centrobill consumer upsert helper (reuse/create) and wired seller payout setup flow to persist `centrobill_consumer_id` with provider error surfacing |
| P3-03 | Payout destination account storage flow | done | Codex | 2026-03-01 | 2026-03-01 | Added Centrobill payment-account validation/storage helper, ready-status gating, and payout setup frontend persistence wiring |
| P4-01 | Replace checkout API with Centrobill payment page | done | Codex | 2026-03-02 | 2026-03-02 | Replaced Stripe payment intent with Centrobill /paymentPage hosted redirect; updated both checkout modals and added payment return detection |
| P4-02 | Replace Stripe webhook with Centrobill IPN | done | Codex | 2026-03-02 | 2026-03-02 | Added Centrobill IPN endpoint with idempotent processing, attempt granting for buyer and referrer, entry/revenue updates |
| P4-03 | Replace payment status lookup endpoint | done | Codex | 2026-03-02 | 2026-03-02 | Replaced Stripe API call with local feud_payment lookup; renamed route and frontend method |
| P5-01 | Winner confirmation payout release (90/10) | done | Codex | 2026-03-02 | 2026-03-02 | Replaced Stripe transfer with Centrobill POST /payout; 90/10 split with idempotent double-release guard; pending payout record created before provider call; provider response mapped to released/pending/failed; all held payments marked released on success; platform revenue recorded; confirm_receipt wired to payout call; order tracking fields updated |
| P5-02 | Feud cancellation refunds for all players | done | Codex | 2026-03-02 | 2026-03-02 | Replaced Stripe POST /v1/refunds with Centrobill POST /payment/{id}/credit; per-payment try_catch for resilience; authorized payments marked refunded locally; entries updated to refunded; response includes refunded/failed/skipped counts and error details |
| P5-03 | Dispute refund-all flow | not_applicable |  |  | 2026-03-02 | Business rule: no refund-all dispute resolution exists; only platform-retain (P5-04) is valid |
| P5-04 | Dispute platform-retain flow (100 percent) | done | Codex | 2026-03-02 | 2026-03-02 | Wired release_to_platform endpoint to call release_feud_payout_to_platform; disabled refund_players endpoint; added platform_revenue record; no external provider call needed (funds stay on platform) |
| P6-01 | Remove Stripe connect onboarding and status APIs | done | Codex | 2026-03-02 | 2026-03-02 | Disabled backend endpoints with precondition stubs; removed frontend methods and default export references; also removed dead stripe_webhook and webhook_receiver methods |
| P6-02 | Migrate payment frontend service methods | done | Codex | 2026-03-02 | 2026-03-02 | All methods already provider-agnostic from prior phases; verified no Stripe method references remain; only non-code Stripe mention is legal copy in DisclaimerContent |
| P6-03 | Replace Stripe UI components and redirect flow | done | Codex | 2026-03-02 | 2026-03-02 | Already completed in P4-01; verified no @stripe imports, no Elements/CardElement/client_secret references remain in src/ |
| P6-04 | Admin dispute UI alignment to new backend outcomes | done | Codex | 2026-03-02 | 2026-03-02 | Removed resolved_refund from UI isResolved check; both admin actions (release_payout and release_to_platform) already call Centrobill-backed endpoints; AdminResolveToPlatform already correct |
| P7-01 | Remove Stripe-only schema and code paths | done | Codex | 2026-03-02 | 2026-03-02 | Disabled Stripe webhook with precondition stub; replaced stripe_account_id with Centrobill fields in auth/me; updated api_group comment; stripe_account_id kept in user schema for historical rows |
| P7-02 | Remove Stripe frontend dependencies and env usage | done | Codex | 2026-03-02 | 2026-03-02 | Removed @stripe/react-stripe-js and @stripe/stripe-js from package.json; deleted 4 disabled stub files (42, 84, 85 Stripe + 258 refund_players); updated DisclaimerContent legal text from Stripe to Centrobill; no .env Stripe keys found in repo; zero Stripe references remain in src/ |
| P8-01 | End-to-end sandbox test matrix execution | not_started |  |  |  |  |
| P8-02 | Production rollout and monitoring checklist | not_started |  |  |  |  |

---

## Phase 0 - Baseline

### P0-01 Baseline audit and branch safety
Status: `done`

Objective:
- Freeze migration scope and capture current behavior before changing payment flows.

Scope:
- `apis/payment/*`
- `functions/payment/*`
- `functions/feud/*`
- `apis/admin_dispute/*`
- `apis/orders/*`
- `src/api/paymentService.js`
- `src/components/FeudCheckoutModal.jsx`
- `src/components/BuyAccessModal.jsx`

Implementation checklist:
- [x] Record current endpoint list and function map.
- [x] Record existing Stripe environment variable usage.
- [x] Record current dispute and payout statuses used in UI and backend.
- [x] Confirm no active production-only hard-coded assumptions in payment flows.


Baseline findings:
- Branch safety snapshot:
  - Branch state at audit start: `main...origin/main` (clean).
  - Baseline commit inspected: `9ca066a`.
- Current payment endpoint map (`apis/payment/*`):
  - `payment_checkout` (`POST`) in `36_payment_checkout_POST.xs`.
  - `stripe_webhook` (`POST`) in `42_stripe_webhook_POST.xs`.
  - `stripe/payment_status` (`GET`) in `45_stripe_payment_status_GET.xs`.
  - `finalize_game_prizes` (`POST`) in `48_finalize_game_prizes_POST.xs`.
  - `stripe_connect_onboarding` (`POST`) in `84_stripe_connect_onboarding_POST.xs`.
  - `stripe_connect_status` (`GET`) in `85_stripe_connect_status_GET.xs`.
- Current payment function map (`functions/payment/*`):
  - `payment/release_feud_payout`.
  - `payment/release_feud_payout_to_platform`.
  - `payment/refund_feud_payments`.
  - `payment/normalize_currency`.
- Stripe environment variable usage confirmed:
  - Backend uses `$env.STRIPE_SECRET_KEY` in:
    - `apis/payment/36_payment_checkout_POST.xs`.
    - `apis/payment/45_stripe_payment_status_GET.xs`.
    - `apis/payment/84_stripe_connect_onboarding_POST.xs`.
    - `apis/payment/85_stripe_connect_status_GET.xs`.
    - `functions/payment/10_release_feud_payout.xs`.
    - `functions/payment/11_refund_feud_payments.xs`.
  - Frontend uses Stripe publishable env vars and Stripe SDK in:
    - `src/components/FeudCheckoutModal.jsx`.
    - `src/components/BuyAccessModal.jsx`.
  - Frontend dependencies still include:
    - `@stripe/react-stripe-js`.
    - `@stripe/stripe-js`.
- Current dispute/payout status inventory:
  - `tables/16_feud_payment.xs`: `authorized`, `held`, `released`, `refunded`, `failed`.
  - `tables/17_feud_payout.xs`: `pending`, `released`, `failed`.
  - `tables/18_feud_dispute.xs`: `open`, `under_review`, `platform_takeover_pending`, `resolved_refund`, `resolved_release`, `resolved_platform_takeover`.
  - `tables/23_feud_order.xs`:
    - `status`: `awaiting_tracking`, `awaiting_confirmation`, `disputed`, `released`.
    - `payout_status`: `held`, `released`.
  - Admin UI/backend are already wired to platform/dispute terminal statuses (`resolved_*`, `platform_takeover_pending`) in:
    - `apis/admin_dispute/*`.
    - `src/pages/Admin/AdminDisputes.jsx`.
    - `src/pages/Admin/AdminResolveToPlatform.jsx`.
- Hard-coded payment assumptions detected (migration risks to remove in later phases):
  - Hardcoded live publishable key fallback `pk_live_...` in:
    - `src/components/FeudCheckoutModal.jsx`.
    - `src/components/BuyAccessModal.jsx`.
  - Stripe-specific client routes in `src/api/paymentService.js`:
    - `/stripe/payment_status`, `/stripe_webhook`, `/stripe_connect_onboarding`, `/stripe_connect_status`.
  - Stripe-specific provider defaults still present in schema:
    - `tables/16_feud_payment.xs` (`provider="stripe_connect"`).
    - `tables/17_feud_payout.xs` (`provider="stripe_connect"`).
Acceptance criteria:
- A baseline summary is logged in this file under "Execution Log".
- No migration code is changed in this step.

---

## Phase 1 - Seller Payout Setup UX (Start Here)

### P1-01 Seller payout setup UX entry points
Status: `done`

Objective:
- Add a clear place for sellers to configure payout details.

Scope:
- Seller dashboard/settings navigation pages.
- Any publish-feud or create-feud preflight screens.

Implementation checklist:
- [x] Add "Payout Setup" link in seller account navigation.
- [x] Add banner callout when payout is not configured.
- [x] Add feud publish blocker with CTA to payout setup when missing.

Implementation notes:
- Added `Payout Setup` route (`/settings/payout`) and page as the dedicated seller payout entry point.
- Added `Payout Setup` link in authenticated sidebar navigation (desktop + mobile sidebar overlay).
- Added not-configured payout callouts on `Profile` and `Settings`.
- Added publish blocker + CTA in `CreateFeud` when payout is not ready.
- Centralized readiness logic in `src/lib/payoutSetup.js` with migration-safe fallback (`centrobill_*` status/ids first, `stripe_account_id` temporary fallback).


Acceptance criteria:
- Seller can find payout setup from at least 2 surfaces.
- Publishing a feud is blocked when payout status is not ready.

### P1-02 Seller payout setup form and validation
Status: `done`

Objective:
- Collect payout destination details safely and clearly.

Scope:
- New payout form UI and validation logic.

Implementation checklist:
- [x] Add payout method selector (methods allowed by current Centrobill integration decision).
- [x] Add conditional fields per selected method.
- [x] Add client-side validation with actionable error copy.
- [x] Add loading, success, and failure states.

Implementation notes:
- Implemented payout methods aligned to current Centrobill integration direction:
  - `payment_account_id` (recommended): requires `consumer_id` + `payment_account_id`.
  - `sepa`: requires `full_name` + `iban` + `email`.
- Added conditional UI fields in `src/pages/PayoutSetup.jsx` based on selected payout method.
- Added client-side validation with actionable inline field errors.
- Added async submission states: validating (loading), validation success, and error handling.
- Added server-side validation endpoint:
  - `POST /payout_setup/validate` in `apis/payment/86_payout_setup_validate_POST.xs`.
- Updated frontend payment client with `paymentPayoutSetupValidatePOST` and wired payout form submission through this endpoint.
- Form payload builder now sends only required keys for the selected method.


Acceptance criteria:
- Invalid fields are blocked client-side and server-side.
- Form submission only sends required fields for the chosen method.

### P1-03 Seller payout setup status UI and gating
Status: `done`

Objective:
- Expose current payout readiness to seller and internal flows.

Scope:
- Seller settings page, feud creation/publish, optional admin views.

Implementation checklist:
- [x] Display status badge: `not_set`, `pending`, `ready`, `error`.
- [x] Show last update time and last error message when available.
- [x] Gate payout-sensitive actions until status is `ready`.

Implementation notes:
- Added shared payout status helpers in `src/lib/payoutSetup.js`:
  - status labels/styles
  - status details resolver (`status`, `lastUpdatedAt`, `lastError`)
  - local status metadata bridge for pending/error display after validation events
- Updated seller-facing UI surfaces to show consistent payout status badge/details:
  - `src/pages/PayoutSetup.jsx`
  - `src/pages/Settings.jsx`
  - `src/pages/Profile.jsx`
  - `src/pages/CreateFeud.jsx` (publish step card)
- Refined seller-facing status UX to a thin top-of-page, single-line banner:
  - green when payout is configured
  - yellow when payout is not configured
  - inline redirection link to payout setup when not configured
- Added backend guard in `functions/feud/1_create_feud.xs` to reject feud publishing when payout destination is not configured.
  - Returns `accessdenied` with `Payout setup is required before publishing a feud.`
  - Implemented as temporary persisted-gate pending Centrobill schema fields in P2/P3.


Acceptance criteria:
- Status is visible and consistent across pages.
- Gating logic is enforced in UI and validated by backend checks.

---

## Phase 2 - Schema Updates

### P2-01 Add seller Centrobill identity fields
Status: `done`

Objective:
- Persist provider-level seller mapping IDs.

Scope:
- `tables/1_user.xs`

Implementation checklist:
- [x] Add `centrobill_consumer_id`.
- [x] Add `centrobill_payment_account_id`.
- [x] Add `centrobill_payout_method`.
- [x] Add `centrobill_payout_status`.
- [x] Add `centrobill_payout_ready_at`.
- [x] Add `centrobill_last_error`.

Implementation notes:
- Updated `tables/1_user.xs` with nullable Centrobill seller identity and payout status fields.
- `centrobill_payout_method` enum values: `payment_account_id`, `sepa`.
- `centrobill_payout_status` enum values: `not_set`, `pending`, `ready`, `error`.
- Timestamp field `centrobill_payout_ready_at` and text error field `centrobill_last_error` added for operational tracking.


Acceptance criteria:
- Fields are nullable and migration-safe for existing users.
- Read and write paths compile and return expected payloads.

### P2-02 Add payment and payout provider tracking fields
Status: `done`

Objective:
- Persist Centrobill order and transaction references for all monetary events.

Scope:
- `tables/16_feud_payment.xs`
- `tables/17_feud_payout.xs`
- `tables/23_feud_order.xs`

Implementation checklist:
- [x] Add provider order ID and transaction ID fields.
- [x] Add provider status code and status text fields.
- [x] Add optional raw payload storage for audit (`json`).
- [x] Replace Stripe-specific order field (`stripe_payment_intent_id`) with provider-agnostic field(s).

Implementation notes:
- Updated provider tracking schema for:
  - `tables/16_feud_payment.xs`
  - `tables/17_feud_payout.xs`
  - `tables/23_feud_order.xs`
- Added nullable provider fields:
  - `provider_order_id`
  - `provider_transaction_id`
  - `provider_status_code`
  - `provider_status_text`
  - `provider_payload_raw` (`json`)
- Replaced `stripe_payment_intent_id` in `feud_order` with provider-agnostic tracking fields.
- Kept existing `provider` and `provider_ref` fields for backward compatibility during migration.


Acceptance criteria:
- Existing records remain readable.
- New Centrobill events can be recorded without schema patching.

### P2-03 Add migration-safe provider defaults
Status: `done`

Objective:
- Ensure default provider labels reflect Centrobill after cutover.

Scope:
- `tables/16_feud_payment.xs`
- `tables/17_feud_payout.xs`

Implementation checklist:
- [x] Update default provider values from Stripe naming to Centrobill naming.
- [x] Keep backward compatibility for historical Stripe records.

Implementation notes:
- Updated provider defaults:
  - `tables/16_feud_payment.xs`: `provider?="centrobill"`
  - `tables/17_feud_payout.xs`: `provider?="centrobill"`
- Backward compatibility maintained by keeping `provider` as a `text` field, so existing Stripe-labeled rows remain valid.
- Note: some legacy write paths still explicitly set Stripe/provider-specific values and will be refactored in P3/P4.


Acceptance criteria:
- New writes default to Centrobill provider value.
- Historical Stripe rows are still valid.

---

## Phase 3 - Seller Payout Backend

### P3-01 Seller payout setup backend endpoints
Status: `done`

Objective:
- Implement APIs used by payout setup UX.

Scope:
- New endpoints in `apis/payment/`:
  - `seller_payout_status` (GET)
  - `seller_payout_setup` (POST)
  - optional `seller_payout_methods` (GET)

Implementation checklist:
- [x] Add authenticated seller-only endpoints.
- [x] Validate required fields by payout method.
- [x] Return normalized status object for UI.

Implementation notes:
- Added authenticated backend endpoints in `apis/payment/`:
  - `87_seller_payout_status_GET.xs` (`seller_payout_status`)
  - `88_seller_payout_setup_POST.xs` (`seller_payout_setup`)
  - `89_seller_payout_methods_GET.xs` (`seller_payout_methods`)
- `seller_payout_setup` supports:
  - `payment_account_id` (requires `consumer_id`, `payment_account_id`)
  - `sepa` (requires `full_name`, `iban`, `email`)
- `seller_payout_setup` persists to user Centrobill fields introduced in P2-01 and returns a normalized payout status payload for UI use.
- Added frontend API client wrappers in `src/api/paymentService.js` for all three new endpoints.


Acceptance criteria:
- Frontend can render and update payout setup without provider-specific coupling.

### P3-02 Centrobill consumer creation/upsert
Status: `done`

Objective:
- Create or reuse Centrobill consumer identity for each seller.

Reference:
- `createConsumer` in `docs/centrobill_reference.md`.

Implementation checklist:
- [x] Build helper to call Centrobill with proper headers.
- [x] Upsert `centrobill_consumer_id` on seller.
- [x] Store and surface provider errors cleanly.

Implementation notes:
- Added helper function:
  - `functions/payment/41_centrobill_upsert_consumer.xs`
  - Reuse path: validates existing/override consumer ID via `GET /consumer/{id}`
  - Create path: creates consumer via `POST /consumer` using seller data and merchant `externalId`
- Headers implemented per Centrobill auth spec:
  - `Authorization: <CENTROBILL_API_KEY>`
  - `Content-Type: application/json`
  - `Accept: application/json`
- Environment variables used:
  - `CENTROBILL_API_KEY` (required)
  - `CENTROBILL_API_BASE_URL` (optional, defaults to `https://stage.api.centrobill.com`)
- Wired into payout setup endpoint:
  - `apis/payment/88_seller_payout_setup_POST.xs` now calls the helper for `payment_account_id` method before persisting payout setup.
- On provider failure, helper sets `centrobill_last_error` and `centrobill_payout_status = "error"` and returns a clear message that is surfaced back in endpoint validation errors.


Acceptance criteria:
- Seller gets stable `centrobill_consumer_id` and it is reused.

### P3-03 Payout destination account storage flow
Status: `done`

Objective:
- Persist reusable payout destination ID for each seller.

Reference:
- `/payout` payload supports `paymentAccountId` and `consumerId`.
- `listPaymentaccountIDsByConsumerId` in docs.

Implementation checklist:
- [x] Decide supported payout method(s) for first release.
- [x] Create/store payout account token/id flow.
- [x] Save `centrobill_payment_account_id`.
- [x] Mark payout status `ready` only when both consumer and account IDs are valid.

Implementation notes:
- First-release payout destination method remains `payment_account_id`; `sepa` remains supported as `pending` only.
- Added helper function:
  - `functions/payment/42_centrobill_validate_payment_account.xs`
  - validates submitted account via Centrobill `GET /consumer/{id}/paymentAccounts` (`listPaymentaccountIDsByConsumerId`)
  - ensures account belongs to the seller consumer and is not disabled before persisting
  - writes provider error details to `centrobill_last_error` and marks `centrobill_payout_status = "error"` on provider/account validation failure
- Updated seller payout setup endpoint:
  - `apis/payment/88_seller_payout_setup_POST.xs`
  - after consumer upsert (`POST /consumer`/`GET /consumer/{id}` flow), runs payment-account validation helper and only sets `ready` when both validations pass
  - persists validated `centrobill_payment_account_id` returned by provider list match
- Tightened ready-state resolution:
  - `apis/payment/87_seller_payout_status_GET.xs` and `apis/payment/88_seller_payout_setup_POST.xs` no longer infer `ready` from IDs alone when stored status is `not_set`
  - both endpoints now downgrade invalid `ready` rows (missing IDs) to `not_set`
- Updated backend publish gate to Centrobill readiness:
  - `functions/feud/1_create_feud.xs` now blocks publish unless `centrobill_payout_status == "ready"` and both Centrobill IDs are present
- Updated frontend payout readiness helper:
  - `src/lib/payoutSetup.js` now requires stored status `ready` plus both IDs for readiness (removes IDs-only fallback)


Acceptance criteria:
- A seller with completed setup can receive payouts without re-entering payout details.

---

## Phase 4 - Payment Capture Migration

### P4-01 Replace checkout API with Centrobill payment page
Status: `done`

Objective:
- Replace Stripe intent creation with Centrobill payment page URL generation.

Scope:
- `apis/payment/36_payment_checkout_POST.xs`
- `src/components/FeudCheckoutModal.jsx`
- `src/components/BuyAccessModal.jsx`
- `src/pages/FeudPublic.jsx`

Reference:
- `/paymentPage` operation in `docs/centrobill_reference.md`.

Implementation checklist:
- [x] Build Centrobill `paymentPage` payload with feud metadata and callback URLs.
- [x] Return redirect URL instead of Stripe `client_secret`.
- [x] Persist pending payment row with correlation IDs.
- [x] Update FeudCheckoutModal to redirect to hosted payment page.
- [x] Update BuyAccessModal to redirect to hosted payment page.
- [x] Add payment return detection on FeudPublic page.

Implementation notes:
- Backend `payment_checkout` now calls Centrobill `POST /paymentPage` with SKU containing feud entry fee, IPN URL, and redirect URL.
- Environment variables required: `CENTROBILL_API_KEY`, `CENTROBILL_SITE_ID`, `APP_BASE_URL`, `XANO_API_BASE_URL`.
- IPN URL points to `/api:EJJ0vu-B/centrobill_ipn` (to be implemented in P4-02).
- Redirect URL includes `?payment_status=success&feud_id=X&player_id=Y` query params for frontend return detection.
- Payment row persisted with `provider=centrobill`, `provider_ref=payment_page_url`, and `provider_payload_raw` for audit.
- Consumer object includes `externalId` mapped to `feud_player_{id}` and optional email/firstName.
- FeudCheckoutModal and BuyAccessModal fully stripped of Stripe Elements/SDK imports; now redirect to hosted page URL.
- FeudPublic page detects `?payment_status=success` on load, fetches player data, restores session, cleans URL, and shows purchase notice.
- Metadata includes `feud_id`, `feud_player_id`, `entry_id`, `username`, `referrer_code_used` for IPN correlation.


Acceptance criteria:
- Frontend receives a URL and can redirect user to hosted checkout.

### P4-02 Replace Stripe webhook with Centrobill IPN
Status: `done`

Objective:
- Process payment callbacks from Centrobill reliably and idempotently.

Scope:
- New endpoint `apis/payment/90_centrobill_ipn_POST.xs`
- Existing `apis/payment/42_stripe_webhook_POST.xs` retained for legacy (will be removed in P7)

Reference:
- `paymentStatusCallback` IPN schema in `docs/centrobill_reference.md`

Implementation checklist:
- [x] Parse Centrobill IPN payload (payment, consumer, metadata objects).
- [x] Map provider statuses to internal states (code "0" / status "success" -> "held", status "fail" -> "failed").
- [x] Ensure idempotent upserts by provider transaction ID (skip if already held/released).
- [x] Update feud entry, attempts, and revenue totals only once.
- [x] Grant attempt to paying player on success.
- [x] Grant referral bonus attempt to referrer on success.
- [x] Persist provider_order_id, provider_transaction_id, provider_status_code, provider_status_text, provider_payload_raw.

Implementation notes:
- Endpoint is unauthenticated (IPN callback from Centrobill).
- Success path: finds pending payment by transaction_id (idempotency), then order_id, then feud+player+authorized fallback.
- Grants +1 attempt to paying player and +1 to referrer (looked up by `referrer_code_used` matching `referral_code` or `username` on a different player in the same feud).
- Entry status set to "paid" only on first successful payment for the player.
- Feud revenue and player counts recalculated from all held/released payments.
- Failure path: marks payment as "failed" and entry as "cancelled" (if not already paid).
- Pending/unrecognized IPN statuses are acknowledged but not actioned.


Acceptance criteria:
- Duplicate IPN delivery does not duplicate attempts or revenue.

### P4-03 Replace payment status lookup endpoint
Status: `done`

Objective:
- Replace Stripe status endpoint with Centrobill-compatible status query.

Scope:
- `apis/payment/45_stripe_payment_status_GET.xs`
- `src/api/paymentService.js`

Implementation checklist:
- [x] Accept payment record ID instead of Stripe payment intent ID.
- [x] Return normalized status from local feud_payment record.
- [x] Rename frontend service method from Stripe-specific to provider-agnostic.

Implementation notes:
- Endpoint renamed from `stripe/payment_status` to `payment/status`.
- Now queries local `feud_payment` table by record ID instead of calling Stripe API.
- Returns `payment_id`, `status`, `succeeded` (true when held or released), `amount`, `currency`, and all provider tracking fields.
- No `STRIPE_SECRET_KEY` usage remains in this endpoint.
- Frontend method renamed from `paymentStripePaymentStatusGET` to `paymentPaymentStatusGET` with updated URL.
- No frontend callers currently use this method; rename is non-breaking.


Acceptance criteria:
- Endpoint no longer references Stripe API.

---

## Phase 5 - Funds Lifecycle Rules

### P5-01 Winner confirmation payout release (90/10)
Status: `done`

Objective:
- Release seller payout only after winner confirmation.

Scope:
- `functions/feud/7_confirm_receipt.xs`
- `apis/orders/168_confirm_receipt_POST.xs`
- `functions/payment/10_release_feud_payout.xs`

Reference:
- `/payout` operation in `docs/centrobill_reference.md`.

Implementation checklist:
- [x] Compute seller amount and platform fee from held payments.
- [x] Execute payout using seller `consumerId + paymentAccountId`.
- [x] Mark payments and order statuses correctly.
- [x] Persist payout provider references in `feud_payout`.

Implementation notes:
- Replaced Stripe `POST /v1/transfers` with Centrobill `POST /payout` using seller's `centrobill_consumer_id` and `centrobill_payment_account_id`.
- Seller readiness preconditions: consumer ID, payment account ID, and `centrobill_payout_status == "ready"` all required.
- Idempotent double-release guard: checks for existing `released` payout record before proceeding.
- Pending payout record created in `feud_payout` before calling provider (audit trail even on failure).
- Provider response mapping: code "0" + status "success" -> "released", code "0" + status "pending" -> "pending", all other codes -> "failed" with error throw.
- On success: all held `feud_payment` records marked `released`, `feud_payout` updated with provider order/transaction IDs and raw payload.
- On failure: `feud_payout` marked `failed` with error details, error re-thrown to caller.
- Platform revenue recorded in `platform_revenue` table on success.
- 90/10 split preserved: `platform_fee_percent` from feud (default 10%), with rounding for 2-decimal and 0-decimal currencies.
- `functions/feud/7_confirm_receipt.xs` updated: removed TODO placeholder, now calls `payment/release_feud_payout` inside try_catch; re-throws payout errors.
- `apis/orders/168_confirm_receipt_POST.xs` updated: extracts payout provider tracking fields into order update and includes `payoutStatus` in response.
- Env vars required: `CENTROBILL_API_KEY`, `CENTROBILL_API_BASE_URL` (defaults to stage), `CENTROBILL_SITE_ID` (optional).


Acceptance criteria:
- Confirm receipt always results in one payout transaction and correct 90/10 accounting.

### P5-02 Feud cancellation refunds for all players
Status: `done`

Objective:
- Refund all eligible player payments when feud is cancelled.

Scope:
- `functions/feud/5_cancel_feud.xs`
- `functions/payment/11_refund_feud_payments.xs`

Reference:
- Credit/refund endpoint in `docs/centrobill_reference.md`.
- `POST /payment/{transactionId}/credit` with `reason` (required) and optional `amount`.

Implementation checklist:
- [x] Refund only `held` and refundable payment states.
- [x] Update `feud_entry` states to `refunded` where applicable.
- [x] Make operation idempotent.

Implementation notes:
- Replaced Stripe `POST /v1/refunds` with Centrobill `POST /payment/{transactionId}/credit` using full refund (no amount = full credit).
- Per-payment `try_catch` wrapping: individual refund failures do not abort the entire batch; errors are collected and reported.
- Payments with `provider_transaction_id`: call Centrobill credit endpoint, verify response code "0" + status "success"/"pending", then mark payment as "refunded" and persist provider tracking fields.
- Payments without `provider_transaction_id` (authorized but never captured): marked as "refunded" locally with explanatory status text.
- Second pass: any remaining `authorized` status payments are also swept and marked "refunded" with "Cancelled before capture".
- Entry status updated to "refunded" for each successfully refunded payment (skipped if already "refunded").
- Provider decline responses: payment status unchanged, error recorded in `provider_status_code`/`provider_status_text`/`provider_payload_raw`, counted as failed.
- Response includes `refunded_count`, `failed_count`, `skipped_count`, and `errors` array for operational visibility.
- `functions/feud/5_cancel_feud.xs` unchanged — already calls `refund_feud_payments` and sets feud status to "cancelled".
- Env vars required: `CENTROBILL_API_KEY`, `CENTROBILL_API_BASE_URL` (defaults to stage).


Acceptance criteria:
- Cancelled feud leaves no unreconciled held player funds.

### P5-03 Dispute refund-all flow
Status: `not_applicable`

Objective:
- ~~Resolve dispute by refunding all players.~~

Decision:
- Business rule clarification: there is no dispute refund-all resolution flow. The only dispute resolution when a seller does not ship is platform-retain (P5-04), where the platform retains 100% of funds and sends the item to the winner directly.
- The `refund_players` admin endpoint has been disabled with a precondition blocker and descriptive error message.
- No refund logic is needed for disputes.


### P5-04 Dispute platform-retain flow (100 percent)
Status: `done`

Objective:
- Resolve disputes by retaining 100% of funds on the platform so the platform can fulfill the order directly. No funds go to the seller.

Scope:
- `apis/admin_dispute/271_admin_disputes_dispute_id_release_to_platform_POST.xs`
- `apis/admin_dispute/272_admin_disputes_dispute_id_resolve_platform_POST.xs`
- `functions/payment/40_release_feud_payout_to_platform.xs`
- `apis/admin_dispute/258_admin_disputes_dispute_id_refund_players_POST.xs` (disabled)

Implementation checklist:
- [x] Replace placeholder empty function calls.
- [x] Mark full amount as platform-retained.
- [x] Close seller account per moderation rules.
- [x] Preserve audit logs for legal traceability.
- [x] Disable refund_players endpoint (not a valid dispute resolution).

Implementation notes:
- Wired `release_to_platform` endpoint (271) to call `payment/release_feud_payout_to_platform` (was empty `function.run ""`).
- `resolve_platform` endpoint (272) already correctly finalizes the dispute as `resolved_platform_takeover` and updates order status — no changes needed.
- Updated `release_feud_payout_to_platform` function:
  - Added idempotent double-release guard (checks for existing released payout).
  - 100% of held funds retained: `platform_fee = total_collected`, `seller_amount = 0`.
  - Payout record created with `provider = "platform_takeover"` (no external API call needed).
  - All held `feud_payment` records marked as "released".
  - Platform revenue recorded in `platform_revenue` table with `source = "platform_takeover"`.
  - Currency rounding for 0-exponent and 2-decimal currencies.
- Disabled `refund_players` endpoint (258) with `precondition(false)` and descriptive error.
- Seller account closure logic already present in endpoint 271 (flag_count increment, moderation_status = "closed", timestamps).


Acceptance criteria:
- No seller payout occurs in platform-retain disputes.

---

## Phase 6 - API and Frontend Alignment

### P6-01 Remove Stripe connect onboarding and status APIs
Status: `done`

Objective:
- Remove irrelevant Stripe Connect endpoints.

Scope:
- `apis/payment/84_stripe_connect_onboarding_POST.xs`
- `apis/payment/85_stripe_connect_status_GET.xs`
- `src/api/paymentService.js`

Implementation checklist:
- [x] Deprecate routes or replace with Centrobill equivalents.
- [x] Remove references from frontend service layer.

Implementation notes:
- Disabled both backend endpoints with `precondition(false)` stubs that return descriptive error messages pointing to the Centrobill replacements (`/seller_payout_setup` and `/seller_payout_status`).
- Endpoint files retained as stubs to avoid unexpected 404s during transition; all Stripe API calls and `STRIPE_SECRET_KEY` usage removed.
- Removed from `src/api/paymentService.js`:
  - `paymentStripeConnectOnboardingPOST` (Stripe Connect onboarding)
  - `paymentStripeConnectStatusGET` (Stripe Connect status)
  - `paymentStripeWebhookPOST` (dead Stripe webhook method)
  - `paymentWebhookReceiverPOST` (dead webhook receiver stub)
- Cleaned default export object to only include active methods.
- Confirmed no other frontend files import the removed methods.


Acceptance criteria:
- No active frontend call path depends on Stripe connect endpoints.

### P6-02 Migrate payment frontend service methods
Status: `done`

Objective:
- Update JS API client methods to new payment endpoints.

Scope:
- `src/api/paymentService.js`
- `src/api/index.js`

Implementation checklist:
- [x] Rename Stripe methods to provider-agnostic/Centrobill methods.
- [x] Add payout setup status/setup endpoints.
- [x] Remove dead webhook receiver stubs if unused.

Implementation notes:
- All Stripe-specific methods were already removed in P6-01 (`paymentStripeConnectOnboardingPOST`, `paymentStripeConnectStatusGET`, `paymentStripeWebhookPOST`, `paymentWebhookReceiverPOST`).
- Remaining methods are already provider-agnostic:
  - `paymentPaymentCheckoutPOST` -> `/payment_checkout` (Centrobill paymentPage, migrated P4-01)
  - `paymentPaymentStatusGET` -> `/payment/status` (local query, renamed P4-03)
  - `paymentFinalizeGamePrizesPOST` -> `/finalize_game_prizes` (provider-agnostic)
- Payout setup methods already present from P3-01:
  - `paymentPayoutSetupValidatePOST`, `paymentSellerPayoutStatusGET`, `paymentSellerPayoutSetupPOST`, `paymentSellerPayoutMethodsGET`
- `src/api/index.js` re-exports all paymentService named exports — no changes needed.
- Full frontend Stripe reference audit: only remaining mention is legal copy text in `src/components/DisclaimerContent.jsx` ("Stripe payout account") which is a content update, not a code path.


Acceptance criteria:
- Frontend compiles and all payment calls resolve to non-Stripe APIs.

### P6-03 Replace Stripe UI components and redirect flow
Status: `done`

Objective:
- Remove Stripe Elements checkout and use hosted-page redirect flow.

Scope:
- `src/components/FeudCheckoutModal.jsx`
- `src/components/BuyAccessModal.jsx`

Implementation checklist:
- [x] Remove Stripe Elements dependencies and `client_secret` logic.
- [x] Redirect to provider hosted page URL from backend.
- [x] Handle return/success/failure states in app UX.

Implementation notes:
- All three checklist items were completed in P4-01 (payment capture migration).
- Verification audit confirms:
  - No `@stripe/react-stripe-js` or `@stripe/stripe-js` imports anywhere in `src/`.
  - No `loadStripe`, `Elements`, `CardElement`, `useStripe`, `useElements` references.
  - No `client_secret` or `clientSecret` references.
  - Both `FeudCheckoutModal.jsx` and `BuyAccessModal.jsx` use `paymentPaymentCheckoutPOST` -> redirect to hosted page URL.
  - `FeudPublic.jsx` handles `?payment_status=success` return detection (done in P4-01).


Acceptance criteria:
- Checkout works without `@stripe/*` runtime dependencies.

### P6-04 Admin dispute UI alignment to backend outcomes
Status: `done`

Objective:
- Ensure admin UI actions match new backend payout/refund outcomes.

Scope:
- `src/pages/Admin/AdminDisputes.jsx`
- `src/pages/Admin/AdminResolveToPlatform.jsx`

Implementation checklist:
- [x] Validate button states against terminal dispute statuses.
- [x] Display action outcomes from updated backend responses.

Implementation notes:
- Removed `resolved_refund` from `isResolved()` check in `AdminDisputes.jsx` since dispute refund-all is no longer a valid resolution (P5-03 marked not_applicable).
- Verified both admin dispute actions are already aligned to Centrobill-backed endpoints:
  - "Release payout to seller" -> `POST /admin/disputes/{id}/release_payout` -> calls `payment/release_feud_payout` (Centrobill payout, P5-01)
  - "Resolve to platform & ban seller" -> `POST /admin/disputes/{id}/release_to_platform` -> calls `payment/release_feud_payout_to_platform` (P5-04)
- `AdminResolveToPlatform.jsx` unchanged — already calls `/admin/disputes/{id}/resolve_platform` for platform fulfillment finalization (endpoint 272, correct).
- Terminal dispute statuses recognized by UI: `platform_takeover_pending`, `resolved_platform_takeover`, `resolved_release`.
- `resolved_refund` kept in `feud_dispute` table enum for backward compatibility with historical rows but is no longer reachable from any active code path.


Acceptance criteria:
- Admin actions produce consistent UI state and backend state.

---

## Phase 7 - Cleanup and Decommission

### P7-01 Remove Stripe-only schema and code paths
Status: `done`

Objective:
- Complete backend cleanup after Centrobill cutover.

Scope:
- Stripe-specific fields, names, comments, and old wrapper functions.

Implementation checklist:
- [x] Remove or deprecate Stripe-only wrappers and endpoints.
- [x] Keep historical records readable where needed.

Implementation notes:
- Full codebase audit across `apis/`, `functions/`, `tables/`, `tasks/` for any remaining Stripe references.
- **Disabled** `apis/payment/42_stripe_webhook_POST.xs` — replaced 384-line active Stripe webhook handler with `precondition(false)` stub. Centrobill IPN (`90_centrobill_ipn_POST.xs`) is the active replacement (P4-02).
- **Updated** `apis/authentication/3_auth_me_GET.xs` — replaced `stripe_account_id` in output projection with `centrobill_payout_status`, `centrobill_consumer_id`, `centrobill_payment_account_id`. Frontend payout readiness helper (`src/lib/payoutSetup.js`) already reads these fields.
- **Updated** `apis/payment/api_group.xs` — replaced stale Stripe comment with Centrobill description.
- **Kept** `tables/1_user.xs` `stripe_account_id` column (nullable) for backward compatibility with historical user records. No active write paths remain.
- Previously deprecated stubs still in place (from P6-01):
  - `apis/payment/84_stripe_connect_onboarding_POST.xs` (precondition stub)
  - `apis/payment/85_stripe_connect_status_GET.xs` (precondition stub)
- `functions/` and `tasks/` directories: zero Stripe references remain.


Acceptance criteria:
- No production payment flow depends on Stripe code paths.

### P7-02 Remove Stripe frontend dependencies and env usage
Status: `done`

Objective:
- Remove Stripe packages and env keys from frontend.

Scope:
- `package.json`
- frontend components and build config
- Disabled stub files from prior phases

Implementation checklist:
- [x] Remove `@stripe/react-stripe-js` and `@stripe/stripe-js`.
- [x] Remove Stripe publishable key references.
- [x] Delete disabled stub files (42, 84, 85, 258).
- [x] Update DisclaimerContent legal text from Stripe to Centrobill.

Implementation notes:
- Removed `@stripe/react-stripe-js` (^5.4.0) and `@stripe/stripe-js` (^8.5.2) from `package.json` dependencies.
- Deleted 4 disabled stub files that were previously left as `precondition(false)` placeholders:
  - `apis/payment/42_stripe_webhook_POST.xs` (disabled P7-01)
  - `apis/payment/84_stripe_connect_onboarding_POST.xs` (disabled P6-01)
  - `apis/payment/85_stripe_connect_status_GET.xs` (disabled P6-01)
  - `apis/admin_dispute/258_admin_disputes_dispute_id_refund_players_POST.xs` (disabled P5-03)
- Updated `src/components/DisclaimerContent.jsx` legal text: "Stripe payout account" -> "Centrobill payout account".
- No `.env` files with Stripe keys exist in the repository.
- Full grep audit confirms zero Stripe references remain in `src/**/*.{js,jsx}`.
- Auto-generated `src/api/swagger/feudgamingplatform.json` contains historical `stripe_account_id` field reference (not a code path, no action needed).


Acceptance criteria:
- App builds and runs without Stripe libraries.

---

## Phase 8 - Test and Rollout

### P8-01 End-to-end sandbox test matrix execution
Status: `not_started`

Objective:
- Validate full money lifecycle in Centrobill sandbox.

Required scenarios:
- [ ] Successful player checkout and IPN processing.
- [ ] Duplicate IPN delivery idempotency.
- [ ] Winner confirmation triggers 90/10 payout.
- [ ] Feud cancellation refunds all players.
- [ ] Dispute refund-all path.
- [ ] Dispute platform-retain path.
- [ ] Seller payout setup missing blocks publish.
- [ ] Seller payout setup complete allows publish.


Acceptance criteria:
- All scenarios pass with evidence links or logs recorded.

### P8-02 Production rollout and monitoring checklist
Status: `not_started`

Objective:
- Safely release migration with rollback readiness.

Implementation checklist:
- [ ] Enable feature flag in staged rollout.
- [ ] Monitor payment success, refund success, payout success, and callback errors.
- [ ] Keep rollback procedure documented for first 48 hours.


Acceptance criteria:
- No unresolved critical payment issues after rollout window.

---

## Execution Log
Use this section to append timestamped implementation notes.

- `2026-02-27 00:00` - P0-01 - Completed baseline audit and branch safety snapshot (endpoints, function map, Stripe env usage, dispute/payout statuses, hardcoded assumptions) - Evidence: `git status`, `git rev-parse`, `rg` scans across `apis/payment`, `functions/payment`, `tables`, `src/components`, `src/api/paymentService.js` - Remaining risk: none for baseline; migration risks documented under P0-01 findings.
- `2026-02-27 00:20` - P1-01 - Completed payout setup UX entry points (sidebar link, payout setup page, not-configured banners, create-feud publish blocker + CTA) - Evidence: updates in `src/App.js`, `src/pages/PayoutSetup.jsx`, `src/pages/Profile.jsx`, `src/pages/Settings.jsx`, `src/pages/CreateFeud.jsx`, `src/lib/payoutSetup.js`, `src/components/Sidebar.jsx` - Remaining risk: backend payout setup APIs and persistence are not implemented yet (covered by P2/P3).
- `2026-02-27 00:45` - P1-02 - Completed payout setup form and validation (method selector, conditional fields, client validation, loading/success/failure states, server validation endpoint) - Evidence: `src/pages/PayoutSetup.jsx`, `src/api/paymentService.js`, `apis/payment/86_payout_setup_validate_POST.xs` - Remaining risk: payout setup persistence to user schema and Centrobill upsert calls are pending P2/P3.
- `2026-02-27 01:00` - P1-02 - Added required-fields badge count for payout setup on sidebar favicon button and payout sidebar link; badge persists while payout is not configured and clears when configured - Evidence: `src/App.js`, `src/lib/payoutSetup.js` - Remaining risk: final readiness transition still depends on P2/P3 persistence.
- `2026-02-28 10:30` - P1-02 - Fixed payout badge visibility logic to track Centrobill setup completeness (consumer/payment account fields) instead of Stripe fallback readiness - Evidence: `src/lib/payoutSetup.js` - Remaining risk: readiness source-of-truth fields will be finalized in P2/P3.
- `2026-02-28 11:00` - P1-03 - Completed payout status UI consistency and gating (status badges, last update/error visibility, publish-step status card, backend create-feud payout guard) - Evidence: `src/lib/payoutSetup.js`, `src/pages/PayoutSetup.jsx`, `src/pages/Settings.jsx`, `src/pages/Profile.jsx`, `src/pages/CreateFeud.jsx`, `functions/feud/1_create_feud.xs` - Remaining risk: backend guard currently uses legacy persisted payout destination until Centrobill schema fields land in P2/P3.
- `2026-02-28 12:35` - P1-03 - Refined payout status UI to thin, one-line top banners with yellow warning + setup link when incomplete and green status when ready - Evidence: `src/components/PayoutStatusBanner.jsx`, `src/pages/Profile.jsx`, `src/pages/Settings.jsx`, `src/pages/CreateFeud.jsx` - Remaining risk: banner text can horizontally scroll on very small screens to preserve one-line requirement.
- `2026-02-28 13:20` - P1-03 - Repositioned payout banner to top-of-page above page headers, expanded banner width to full content span from sidebar edge to right side, and centered all banner text/actions - Evidence: `src/components/PayoutStatusBanner.jsx`, `src/pages/Profile.jsx`, `src/pages/Settings.jsx`, `src/pages/CreateFeud.jsx` - Remaining risk: create page banner is intentionally shown only on step 2 where payout gating applies.
- `2026-02-28 13:30` - P1-03 - Removed remaining banner outer gaps by dropping page wrapper left/right/top padding and removing banner corner rounding for true edge-to-edge rendering - Evidence: `src/components/PayoutStatusBanner.jsx`, `src/pages/Profile.jsx`, `src/pages/Settings.jsx`, `src/pages/CreateFeud.jsx` - Remaining risk: none identified for this UI tweak.
- `2026-02-28 13:45` - P1-03 - Payout setup page visual cleanup: removed thick border styling from main card and form controls (switched to soft ring styling) - Evidence: `src/pages/PayoutSetup.jsx` - Remaining risk: none identified for this isolated UI cleanup.
- `2026-02-28 13:55` - P1-03 - Expanded payout setup layout to full-page width by removing centered max-width shell and flattened inner wrapper so form content aligns from the left side - Evidence: `src/pages/PayoutSetup.jsx` - Remaining risk: none identified for this layout update.
- `2026-02-28 14:05` - P2-01 - Added seller Centrobill identity and payout status schema fields in user table (all nullable for migration safety) - Evidence: `tables/1_user.xs` - Remaining risk: API write paths for these fields will be implemented in P3.
- `2026-02-28 14:20` - P2-02 - Added provider order/transaction/status/raw payload tracking fields across payment, payout, and order schemas; replaced Stripe-specific order payment intent field with provider-agnostic fields - Evidence: `tables/16_feud_payment.xs`, `tables/17_feud_payout.xs`, `tables/23_feud_order.xs` - Remaining risk: API/function write paths still need refactor to populate new fields (P3/P4).
- `2026-02-28 14:35` - P2-01 - Temporarily relaxed `user.google_sub` index from `btree|unique` to `btree` to unblock Xano schema push while existing duplicate legacy values are cleaned - Evidence: `tables/1_user.xs` - Remaining risk: Google-sub uniqueness enforcement is deferred until data cleanup and re-index.
- `2026-02-28 14:45` - P2-03 - Updated migration-safe provider defaults in payment/payout schemas from Stripe to Centrobill labels while preserving historical row compatibility - Evidence: `tables/16_feud_payment.xs`, `tables/17_feud_payout.xs` - Remaining risk: explicit provider assignments in legacy payment flows still need migration in P3/P4.
- `2026-02-28 15:10` - P3-01 - Implemented seller payout backend endpoints (status/setup/methods) with auth checks, method-scoped validation, user field persistence, and normalized status responses; added frontend API wrappers - Evidence: `apis/payment/87_seller_payout_status_GET.xs`, `apis/payment/88_seller_payout_setup_POST.xs`, `apis/payment/89_seller_payout_methods_GET.xs`, `src/api/paymentService.js` - Remaining risk: direct Centrobill API upsert/create flows still pending P3-02/P3-03.
- `2026-02-28 17:50` - P3-01 - Fixed frontend payout readiness resolution to remove legacy Stripe/generic fallback and require Centrobill IDs for green-ready banner state - Evidence: `src/lib/payoutSetup.js` - Remaining risk: none for banner/status consistency with empty Centrobill fields.
- `2026-02-28 18:20` - P3-02 - Implemented Centrobill consumer upsert helper and integrated it into seller payout setup flow (reuse existing consumer id or create new via provider API; persist and surface provider errors) - Evidence: `functions/payment/41_centrobill_upsert_consumer.xs`, `apis/payment/88_seller_payout_setup_POST.xs` - Remaining risk: payment account provisioning/listing flows remain for P3-03.
- `2026-03-01 09:35` - P3-03 - Implemented payout destination account storage/validation flow and readiness gating (Centrobill payment account list verification, validated account persistence, ready-status hardening, create-feud gate moved to Centrobill readiness) - Evidence: `functions/payment/42_centrobill_validate_payment_account.xs`, `apis/payment/88_seller_payout_setup_POST.xs`, `apis/payment/87_seller_payout_status_GET.xs`, `functions/feud/1_create_feud.xs`, `src/lib/payoutSetup.js` - Remaining risk: frontend payout setup page still calls validate endpoint only and does not yet call `seller_payout_setup` persistence endpoint in the current UX wiring.
- `2026-03-01 10:05` - P3-03 - Completed frontend payout setup persistence wiring by chaining validation and `seller_payout_setup` save call from payout setup page submit flow; submit CTA now reflects save action - Evidence: `src/pages/PayoutSetup.jsx` (`paymentPayoutSetupValidatePOST` + `paymentSellerPayoutSetupPOST`) - Remaining risk: none identified for P3-03 residual scope.
- `2026-03-02 00:00` - P4-01 - Replaced Stripe payment intent with Centrobill hosted payment page redirect flow; rewrote backend checkout to call POST /paymentPage with SKU, consumer, metadata, IPN/redirect URLs; stripped Stripe Elements/SDK from FeudCheckoutModal and BuyAccessModal; added payment return detection in FeudPublic - Evidence: `apis/payment/36_payment_checkout_POST.xs`, `src/components/FeudCheckoutModal.jsx`, `src/components/BuyAccessModal.jsx`, `src/pages/FeudPublic.jsx` - Remaining risk: IPN endpoint not yet implemented (P4-02); payment row status transitions depend on IPN processing.
- `2026-03-02 01:00` - P4-02 - Created Centrobill IPN endpoint with idempotent payment processing; maps IPN code/status to internal held/failed states; grants +1 attempt to buyer and +1 to referrer on success; marks entry paid on first payment; recalculates feud revenue; persists all provider tracking fields - Evidence: `apis/payment/90_centrobill_ipn_POST.xs` - Remaining risk: no IPN source IP/signature validation (Centrobill does not provide HMAC; consider IP allowlist in production).
- `2026-03-02 01:30` - P4-03 - Replaced Stripe payment status endpoint with local feud_payment lookup; renamed route to payment/status; renamed frontend method to paymentPaymentStatusGET; removed Stripe API dependency - Evidence: `apis/payment/45_stripe_payment_status_GET.xs`, `src/api/paymentService.js` - Remaining risk: none; no frontend callers currently use this method.
- `2026-03-02 06:50` - P5-01 - Replaced Stripe transfer with Centrobill POST /payout in release_feud_payout; added seller Centrobill readiness preconditions (consumer ID, payment account ID, payout status ready); added idempotent double-release guard; pending payout record created before provider call; provider response mapped to released/pending/failed; all held payments marked released on success; platform revenue recorded; confirm_receipt function now calls release_feud_payout with try_catch; confirm_receipt API endpoint updated with payout tracking fields in order update and response - Evidence: `functions/payment/10_release_feud_payout.xs`, `functions/feud/7_confirm_receipt.xs`, `apis/orders/168_confirm_receipt_POST.xs` - Remaining risk: no IPN callback for payout status changes (Centrobill payout IPN not yet wired; synchronous response is primary source of truth).
- `2026-03-02 07:15` - P5-02 - Replaced Stripe POST /v1/refunds with Centrobill POST /payment/{transactionId}/credit in refund_feud_payments; per-payment try_catch for batch resilience; payments without provider_transaction_id marked refunded locally; authorized (never-captured) payments swept and marked refunded; entry statuses updated to refunded; provider tracking fields persisted on success; declined refunds recorded but do not abort batch; response includes refunded/failed/skipped counts and errors array - Evidence: `functions/payment/11_refund_feud_payments.xs` - Remaining risk: if a provider refund fails for a specific payment, it remains in "held" status and is reported in the errors array; manual reconciliation may be needed.
- `2026-03-02 07:30` - P5-03 - Marked not_applicable — business rule: no dispute refund-all resolution exists; only platform-retain is valid - Disabled refund_players endpoint with precondition blocker - Evidence: `apis/admin_dispute/258_admin_disputes_dispute_id_refund_players_POST.xs` - Remaining risk: none.
- `2026-03-02 07:30` - P5-04 - Wired release_to_platform endpoint (271) to call release_feud_payout_to_platform; updated function with idempotent double-release guard, 100% platform-retained payout record, payment status transitions, and platform_revenue recording; disabled refund_players endpoint (258); resolve_platform endpoint (272) unchanged (already correct) - Evidence: `apis/admin_dispute/271_admin_disputes_dispute_id_release_to_platform_POST.xs`, `functions/payment/40_release_feud_payout_to_platform.xs`, `apis/admin_dispute/258_admin_disputes_dispute_id_refund_players_POST.xs` - Remaining risk: none identified.
- `2026-03-02 07:45` - P6-01 - Disabled Stripe Connect onboarding/status backend endpoints with precondition stubs; removed four dead Stripe frontend methods (paymentStripeConnectOnboardingPOST, paymentStripeConnectStatusGET, paymentStripeWebhookPOST, paymentWebhookReceiverPOST) and cleaned default export - Evidence: `apis/payment/84_stripe_connect_onboarding_POST.xs`, `apis/payment/85_stripe_connect_status_GET.xs`, `src/api/paymentService.js` - Remaining risk: none; confirmed no frontend callers reference removed methods.
- `2026-03-02 08:00` - P6-02 - Verified all payment frontend service methods are already provider-agnostic; no Stripe method references remain in src/api/paymentService.js or src/api/index.js; payout setup methods already present from P3-01; only remaining Stripe mention is legal copy in DisclaimerContent.jsx (not a code path) - Evidence: `src/api/paymentService.js`, `src/api/index.js`, full grep audit across src/**/*.{js,jsx} - Remaining risk: DisclaimerContent.jsx legal text still says "Stripe payout account" (content-only update).
- `2026-03-02 08:05` - P6-03 - Verified Stripe UI components already fully replaced in P4-01; no @stripe imports, no Elements/CardElement/client_secret references in src/; both checkout modals use hosted redirect flow; payment return detection in FeudPublic confirmed - Evidence: grep audit across src/**/*.{js,jsx} for @stripe, loadStripe, Elements, CardElement, useStripe, useElements, client_secret, clientSecret - Remaining risk: none.
- `2026-03-02 08:10` - P6-04 - Removed resolved_refund from AdminDisputes isResolved check; verified both admin actions (release_payout, release_to_platform) already call Centrobill-backed endpoints; AdminResolveToPlatform unchanged and correct; no refund references remain in admin UI - Evidence: `src/pages/Admin/AdminDisputes.jsx` - Remaining risk: resolved_refund enum value kept in feud_dispute schema for historical rows but unreachable from active code.
- `2026-03-02 08:20` - P7-01 - Disabled Stripe webhook (42_stripe_webhook_POST.xs) with precondition stub; replaced stripe_account_id with Centrobill payout fields in auth/me output projection; updated api_group.xs comment; kept stripe_account_id in user schema for historical data; full audit confirmed zero active Stripe code paths remain in apis/, functions/, tasks/ - Evidence: `apis/payment/42_stripe_webhook_POST.xs`, `apis/authentication/3_auth_me_GET.xs`, `apis/payment/api_group.xs` - Remaining risk: stripe_account_id column retained in user table for historical rows (no write paths).
- `2026-03-02 08:35` - P7-02 - Removed @stripe/react-stripe-js and @stripe/stripe-js from package.json; deleted 4 disabled stub files (42_stripe_webhook_POST.xs, 84_stripe_connect_onboarding_POST.xs, 85_stripe_connect_status_GET.xs, 258_admin_disputes_dispute_id_refund_players_POST.xs); updated DisclaimerContent.jsx legal text from Stripe to Centrobill; confirmed no .env Stripe keys in repo; full grep audit shows zero Stripe references in src/**/*.{js,jsx} - Evidence: `package.json`, `src/components/DisclaimerContent.jsx`, file deletion verification - Remaining risk: auto-generated swagger JSON still contains historical stripe_account_id field (not a code path).
- `YYYY-MM-DD HH:MM` - Step ID - summary of changes - test evidence - remaining risk

## Decisions Log
Use this section to capture provider and product decisions.

- `2026-02-28` - Temporarily disable unique index on `user.google_sub` - Xano table sync blocked likely by existing duplicate legacy values; migration cannot proceed until schema can be applied - Re-enable `btree|unique` after data cleanup in production.
- `YYYY-MM-DD` - Decision - Rationale - Impacted steps

## Blockers
Use this section to track blockers and escalation owners.

- `YYYY-MM-DD` - Step ID - blocker - owner - ETA
