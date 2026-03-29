# Payment Processor Integration Tracker

## Objective
Implement a processor-neutral payment layer for all payment, payout, refund, and dispute money flows, preserving Feud business rules:
- Capture player payments via the active payment provider.
- Hold funds until winner confirms receipt.
- Release 90 percent to seller and keep 10 percent platform fee after confirmation.
- Refund all players when feud is cancelled.
- Retain 100 percent for platform when dispute review confirms scam or non-delivery and platform takes over fulfillment.

## Design Principles
- All payment logic must be isolated behind provider-agnostic function and API contracts.
- No provider SDK or API URL must appear in frontend components; use the backend as the single integration point.
- Schema fields must use generic `provider_*` naming so swapping providers requires only backend function changes.
- Environment variables must follow the `PAYMENT_PROVIDER_*` naming convention.
- The active provider reference doc is stored in `docs/` and linked below.

## Primary References
- `docs/` — payment provider reference doc for the active provider (update link when switching providers)
- `docs/xanoscript_reference.md` (all `.xs` syntax and style)
- `AGENTS.md` (project development rules)

## Tracking Rules
- Keep every step status updated before and after each implementation change.
- Each step must include: implementation notes, test evidence, and unresolved risks.
- Do not mark any step complete without passing the listed acceptance criteria.

## Status Legend
- `not_started`
- `in_progress`
- `blocked`
- `done`
- `not_applicable`

## Progress Board
| ID | Step | Status | Owner | Started | Completed | Notes |
|---|---|---|---|---|---|---|
| P0-01 | Baseline audit and branch safety | not_started | | | | |
| P1-01 | Seller payout setup UX entry points | not_started | | | | |
| P1-02 | Seller payout setup form and validation | not_started | | | | |
| P1-03 | Seller payout setup status UI and gating | not_started | | | | |
| P2-01 | Add seller provider identity fields to schema | not_started | | | | |
| P2-02 | Add provider tracking fields to payment tables | not_started | | | | |
| P2-03 | Set migration-safe provider defaults in schema | not_started | | | | |
| P3-01 | Seller payout setup backend endpoints | not_started | | | | |
| P3-02 | Provider consumer identity creation/upsert | not_started | | | | |
| P3-03 | Payout destination account storage flow | not_started | | | | |
| P4-01 | Checkout API with hosted payment page redirect | not_started | | | | |
| P4-02 | Provider payment callback/webhook endpoint | not_started | | | | |
| P4-03 | Provider-agnostic payment status lookup | not_started | | | | |
| P5-01 | Winner confirmation payout release (90/10) | not_started | | | | |
| P5-02 | Feud cancellation refunds for all players | not_started | | | | |
| P5-03 | Dispute refund-all flow | not_applicable | | | | Business rule: no refund-all dispute resolution; only platform-retain (P5-04) is valid |
| P5-04 | Dispute platform-retain flow (100 percent) | not_started | | | | |
| P6-01 | Remove legacy provider-specific onboarding APIs | not_started | | | | |
| P6-02 | Provider-agnostic frontend payment service | not_started | | | | |
| P6-03 | Remove legacy UI components and redirect flow | not_started | | | | |
| P6-04 | Admin dispute UI alignment to backend outcomes | not_started | | | | |
| P7-01 | Remove legacy provider schema and code paths | not_started | | | | |
| P7-02 | Remove legacy frontend dependencies and env keys | not_started | | | | |
| P8-01 | End-to-end sandbox test matrix execution | not_started | | | | |
| P8-02 | Production rollout and monitoring checklist | not_started | | | | |

---

## Phase 0 - Baseline

### P0-01 Baseline audit and branch safety
Status: `not_started`

Objective:
- Capture current payment endpoint map, function map, environment variable usage, status inventories, and hardcoded assumptions before making any changes.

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
- [ ] Record current endpoint list and function map.
- [ ] Record existing provider environment variable usage across backend and frontend.
- [ ] Record current dispute and payout statuses used in UI and backend.
- [ ] Confirm no active production-only hardcoded provider assumptions in payment flows.

Acceptance criteria:
- A baseline summary is logged in this file under "Execution Log".
- No payment code is changed in this step.

---

## Phase 1 - Seller Payout Setup UX

### P1-01 Seller payout setup UX entry points
Status: `not_started`

Objective:
- Add visible, reachable entry points for sellers to configure payout details.

Scope:
- Seller dashboard/settings navigation pages.
- Publish-feud or create-feud preflight screens.

Implementation checklist:
- [ ] Add "Payout Setup" link in seller account navigation.
- [ ] Add banner callout when payout is not configured.
- [ ] Add feud publish blocker with CTA to payout setup when missing.

Acceptance criteria:
- Seller can find payout setup from at least 2 surfaces.
- Publishing a feud is blocked when payout status is not ready.

### P1-02 Seller payout setup form and validation
Status: `not_started`

Objective:
- Collect payout destination details safely and clearly.

Scope:
- New payout form UI and validation logic.

Implementation checklist:
- [ ] Add payout method selector driven by supported methods from the active provider.
- [ ] Add conditional fields per selected method.
- [ ] Add client-side validation with actionable error copy.
- [ ] Add loading, success, and failure states.
- [ ] **Defer SSN collection** — do not ask for identity verification (SSN/DOB/address) on signup or profile creation. Only surface the identity form when the user actively navigates to payout setup or attempts their first withdrawal. This is the standard industry pattern (Venmo, Cash App, etc.) and dramatically reduces abandonment.
- [ ] **Use Finix's hosted Onboarding Form (white-label option)** — Finix provides a pre-built, Finix-hosted identity verification form. Redirecting sellers to this form shifts the trust burden to a regulated financial entity rather than Feud. Evaluate this as the preferred path for SSN/identity collection before building a custom form. See `docs/finix_reference.md` Section 3 and the Finix Dashboard for Onboarding Form configuration.
- [ ] **Trust-building copy** — If a custom form is used instead of Finix's hosted form, the following messaging must appear immediately above the SSN field: *"To comply with US financial regulations, your identity must be verified before we can send money to your bank account. Your Social Security Number is submitted directly and securely to our payment processor — it is never stored on Feud's servers."*
- [ ] **No SSN storage** — Raw SSN must never be written to any Feud database table or logged. The only value persisted after successful submission is `provider_consumer_id` (the opaque identity token returned by the provider).

Acceptance criteria:
- Invalid fields are blocked client-side and server-side.
- Form submission only sends required fields for the chosen method.
- SSN field is never present outside of the dedicated payout setup flow.
- Raw SSN does not appear in any Feud API request body, log, or database record after the provider call completes.

### P1-03 Seller payout setup status UI and gating
Status: `not_started`

Objective:
- Expose current payout readiness to seller and internal flows.

Scope:
- Seller settings page, feud creation/publish, optional admin views.

Implementation checklist:
- [ ] Display status badge: `not_set`, `pending`, `ready`, `error`.
- [ ] Show last update time and last error message when available.
- [ ] Gate payout-sensitive actions until status is `ready`.

Acceptance criteria:
- Status is visible and consistent across pages.
- Gating logic is enforced in UI and validated by backend checks.

---

## Phase 2 - Schema Updates

### P2-01 Add seller provider identity fields to schema
Status: `not_started`

Objective:
- Persist provider-level seller mapping IDs using generic field names so swapping providers requires only value updates, not schema changes.

Scope:
- `tables/1_user.xs`

Implementation checklist:
- [ ] Add `provider_consumer_id` — the seller's identity token with the active payment provider.
- [ ] Add `provider_payout_destination_id` — the seller's payout destination account token.
- [ ] Add `provider_payout_method` — the payout delivery method selected by the seller.
- [ ] Add `provider_payout_status` — readiness state: `not_set`, `pending`, `ready`, `error`.
- [ ] Add `provider_payout_ready_at` — timestamp when status last reached `ready`.
- [ ] Add `provider_last_error` — last provider error message for operational visibility.

Acceptance criteria:
- Fields are nullable and safe for existing users.
- Read and write paths compile and return expected payloads.

### P2-02 Add provider tracking fields to payment tables
Status: `not_started`

Objective:
- Persist provider order and transaction references for all monetary events in a provider-neutral schema.

Scope:
- `tables/16_feud_payment.xs`
- `tables/17_feud_payout.xs`
- `tables/23_feud_order.xs`

Implementation checklist:
- [ ] Add `provider_order_id` and `provider_transaction_id` fields.
- [ ] Add `provider_status_code` and `provider_status_text` fields.
- [ ] Add `provider_payload_raw` (`json`) for raw callback/response audit storage.
- [ ] Replace any legacy provider-specific payment reference field with generic `provider_ref`.

Acceptance criteria:
- Existing records remain readable.
- New provider events can be recorded without schema changes.

### P2-03 Set migration-safe provider defaults in schema
Status: `not_started`

Objective:
- Ensure the `provider` default values in payment tables reflect the currently active provider so new records are correctly labeled without explicit write-path changes.

Scope:
- `tables/16_feud_payment.xs`
- `tables/17_feud_payout.xs`

Implementation checklist:
- [ ] Update the `provider` column default value in both tables to the active provider label.
- [ ] Confirm `provider` remains a `text` field (not an enum) to keep historical rows valid.

Acceptance criteria:
- New payment/payout rows carry the current provider label by default.
- Historical rows with prior provider labels remain readable.

---

## Phase 3 - Seller Payout Backend

### P3-01 Seller payout setup backend endpoints
Status: `not_started`

Objective:
- Implement APIs used by the payout setup UX, decoupled from any specific provider.

Scope:
- `apis/payment/87_seller_payout_status_GET.xs`
- `apis/payment/88_seller_payout_setup_POST.xs`
- `apis/payment/89_seller_payout_methods_GET.xs`

Implementation checklist:
- [ ] Add authenticated seller-only endpoints.
- [ ] Validate required fields by payout method.
- [ ] Return normalized status object for UI.

Acceptance criteria:
- Frontend can render and update payout setup without provider-specific coupling.

### P3-02 Provider consumer identity creation/upsert
Status: `not_started`

Objective:
- Create or reuse a provider-side consumer/identity record for each seller, storing the result in the generic `provider_consumer_id` field.

Scope:
- `functions/payment/41_provider_upsert_consumer.xs`
- `apis/payment/88_seller_payout_setup_POST.xs`

Reference:
- Active provider reference doc in `docs/`.

Implementation checklist:
- [ ] Build helper function that calls the provider's consumer create/lookup API.
- [ ] Upsert `provider_consumer_id` on the seller user record.
- [ ] Store and surface provider errors cleanly via `provider_last_error` and `provider_payout_status = "error"`.

Acceptance criteria:
- Seller gets a stable `provider_consumer_id` that is reused across sessions.

### P3-03 Payout destination account storage flow
Status: `not_started`

Objective:
- Validate and persist a reusable payout destination token/ID for each seller into `provider_payout_destination_id`.

Scope:
- `functions/payment/42_provider_validate_payout_destination.xs`
- `apis/payment/88_seller_payout_setup_POST.xs`
- `apis/payment/87_seller_payout_status_GET.xs`
- `src/lib/payoutSetup.js`

Implementation checklist:
- [ ] Confirm supported payout methods for the current provider integration.
- [ ] Validate the submitted destination ID/token against the provider API.
- [ ] Persist validated `provider_payout_destination_id` to user record.
- [ ] Mark payout status `ready` only when both consumer ID and destination ID are valid.

Acceptance criteria:
- A seller with completed setup can receive payouts without re-entering payout details.

---

## Phase 4 - Payment Capture

### P4-01 Checkout API with hosted payment page redirect
Status: `not_started`

Objective:
- Replace any embedded payment widget with a backend-generated hosted payment page URL so the frontend never handles card data or provider-specific SDKs.

Scope:
- `apis/payment/36_payment_checkout_POST.xs`
- `src/components/FeudCheckoutModal.jsx`
- `src/components/BuyAccessModal.jsx`
- `src/pages/FeudPublic.jsx`

Reference:
- Active provider reference doc in `docs/` (hosted payment page operation).

Implementation checklist:
- [ ] Build provider payment page request payload with feud metadata and callback URLs.
- [ ] Return a redirect URL from the backend; frontend never receives provider credentials.
- [ ] Persist a pending payment row with correlation IDs before redirecting.
- [ ] Update `FeudCheckoutModal` to redirect to the hosted payment page URL.
- [ ] Update `BuyAccessModal` to redirect to the hosted payment page URL.
- [ ] Add payment return detection on `FeudPublic` page.

Acceptance criteria:
- Frontend receives a URL and redirects; no provider SDK or credentials are loaded in the browser.

### P4-02 Provider payment callback/webhook endpoint
Status: `not_started`

Objective:
- Process payment status callbacks from the active provider reliably and idempotently.

Scope:
- `apis/payment/90_provider_callback_POST.xs`

Reference:
- Active provider reference doc in `docs/` (payment status callback / IPN schema).

Implementation checklist:
- [ ] Parse provider callback payload and extract payment ID, status, and metadata.
- [ ] Map provider status values to internal states: success → `held`, failure → `failed`.
- [ ] Ensure idempotent upserts keyed by `provider_transaction_id` (skip if already `held`/`released`).
- [ ] Update feud entry, attempts, and revenue totals only once per payment event.
- [ ] Grant +1 attempt to the paying player on success.
- [ ] Grant +1 referral bonus attempt to referrer on success.
- [ ] Persist `provider_order_id`, `provider_transaction_id`, `provider_status_code`, `provider_status_text`, `provider_payload_raw`.

Acceptance criteria:
- Duplicate callback delivery does not duplicate attempts or revenue.

### P4-03 Provider-agnostic payment status lookup
Status: `not_started`

Objective:
- Expose a payment status endpoint that reads from the local `feud_payment` record rather than calling any external provider API.

Scope:
- `apis/payment/45_payment_status_GET.xs`
- `src/api/paymentService.js`

Implementation checklist:
- [ ] Accept internal `payment_id` as the lookup key.
- [ ] Return normalized status from the local `feud_payment` record.
- [ ] Ensure frontend service method uses a provider-agnostic name.

Acceptance criteria:
- Endpoint returns status without calling any external provider API.

---

## Phase 5 - Funds Lifecycle Rules

### P5-01 Winner confirmation payout release (90/10)
Status: `not_started`

Objective:
- Release seller payout only after the winner confirms receipt, using the seller's stored provider identity.

Scope:
- `functions/feud/7_confirm_receipt.xs`
- `apis/orders/168_confirm_receipt_POST.xs`
- `functions/payment/10_release_feud_payout.xs`

Reference:
- Active provider reference doc in `docs/` (payout operation).

Implementation checklist:
- [ ] Precondition: seller `provider_payout_status == "ready"` and both `provider_consumer_id` and `provider_payout_destination_id` are present.
- [ ] Compute seller amount (90%) and platform fee (10%) from total held payments.
- [ ] Call the provider payout API using the seller's stored consumer and destination IDs.
- [ ] Mark all held `feud_payment` records as `released` on success.
- [ ] Persist payout provider references (`provider_order_id`, `provider_transaction_id`, `provider_payload_raw`) in `feud_payout`.
- [ ] Record platform revenue in `platform_revenue` table.

Acceptance criteria:
- Confirm receipt always results in exactly one payout transaction and correct 90/10 accounting.

### P5-02 Feud cancellation refunds for all players
Status: `not_started`

Objective:
- Refund all eligible player payments when a feud is cancelled, using the active provider's refund/credit API.

Scope:
- `functions/feud/5_cancel_feud.xs`
- `functions/payment/11_refund_feud_payments.xs`

Reference:
- Active provider reference doc in `docs/` (refund/credit operation).

Implementation checklist:
- [ ] Refund only `held` payment statuses (skip `released`, `refunded`, `failed`).
- [ ] Update `feud_entry` status to `refunded` for each successfully refunded payment.
- [ ] Make the operation idempotent (already-refunded payments are skipped and counted).

Acceptance criteria:
- Cancelled feud leaves no unreconciled held player funds.

### P5-03 Dispute refund-all flow
Status: `not_applicable`

Objective:
- ~~Resolve dispute by refunding all players.~~

Decision:
- Business rule: there is no dispute refund-all resolution flow. The only valid dispute resolution when a seller does not ship is platform-retain (P5-04), where the platform retains 100% of funds and fulfills the order directly.
- The `refund_players` admin endpoint has been disabled with a precondition blocker and descriptive error message.


### P5-04 Dispute platform-retain flow (100 percent)
Status: `not_started`

Objective:
- Resolve disputes by retaining 100% of held funds on the platform so the platform can fulfill the order directly. No funds go to the seller.

Scope:
- `apis/admin_dispute/271_admin_disputes_dispute_id_release_to_platform_POST.xs`
- `apis/admin_dispute/272_admin_disputes_dispute_id_resolve_platform_POST.xs`
- `functions/payment/40_release_feud_payout_to_platform.xs`
- `apis/admin_dispute/258_admin_disputes_dispute_id_refund_players_POST.xs` (disabled)

Implementation checklist:
- [ ] Wire `release_to_platform` endpoint to call `payment/release_feud_payout_to_platform`.
- [ ] Mark full amount as platform-retained (no external provider payout call).
- [ ] Close seller account per moderation rules.
- [ ] Preserve audit logs for legal traceability.
- [ ] Disable `refund_players` endpoint (not a valid dispute resolution).

Acceptance criteria:
- No seller payout occurs in platform-retain disputes.

---

## Phase 6 - API and Frontend Alignment

### P6-01 Remove legacy provider-specific onboarding APIs
Status: `not_started`

Objective:
- Remove backend endpoints and frontend methods that were specific to the previous provider's onboarding and status flows.

Scope:
- Disabled endpoint stubs in `apis/payment/`
- `src/api/paymentService.js`

Implementation checklist:
- [ ] Disable legacy provider-specific backend endpoint files with `precondition(false)` stubs.
- [ ] Remove corresponding methods from the frontend payment service layer.
- [ ] Remove dead webhook receiver stubs.

Acceptance criteria:
- No active frontend call path depends on any legacy provider-specific endpoint.

### P6-02 Provider-agnostic frontend payment service
Status: `not_started`

Objective:
- Ensure all frontend payment service methods use provider-neutral names and routes so the JS client never encodes provider assumptions.

Scope:
- `src/api/paymentService.js`
- `src/api/index.js`

Implementation checklist:
- [ ] Confirm all active methods use provider-agnostic names and route paths.
- [ ] Payout setup methods are present and use generic names.
- [ ] No legacy provider method names remain.

Acceptance criteria:
- Frontend compiles and all payment calls resolve to provider-agnostic API routes.

### P6-03 Remove legacy UI components and redirect flow
Status: `not_started`

Objective:
- Remove any embedded provider payment widget (SDK-loaded iframe/card element) and replace with the hosted-page redirect flow from P4-01.

Scope:
- `src/components/FeudCheckoutModal.jsx`
- `src/components/BuyAccessModal.jsx`

Implementation checklist:
- [ ] Remove embedded payment widget dependencies and any stored credential/secret logic.
- [ ] Redirect to provider hosted page URL returned by the `payment_checkout` backend endpoint.
- [ ] Handle return/success/failure states in app UX.

Acceptance criteria:
- Checkout works without any provider SDK loaded in the browser.

### P6-04 Admin dispute UI alignment to backend outcomes
Status: `not_started`

Objective:
- Ensure admin UI actions and state checks reflect the current backend dispute resolution outcomes.

Scope:
- `src/pages/Admin/AdminDisputes.jsx`
- `src/pages/Admin/AdminResolveToPlatform.jsx`

Implementation checklist:
- [ ] Validate button/locked states against current terminal dispute statuses.
- [ ] Display action outcomes from updated backend responses.

Acceptance criteria:
- Admin actions produce consistent UI state and backend state.

---

## Phase 7 - Cleanup and Decommission

### P7-01 Remove legacy provider schema and code paths
Status: `not_started`

Objective:
- Complete backend cleanup by removing all references to the previous provider from code paths, comments, and projections.

Scope:
- Legacy webhook/callback endpoint file
- `apis/authentication/3_auth_me_GET.xs` (output projection)
- `apis/payment/api_group.xs` (group description)
- `tables/1_user.xs` (legacy identity column)

Implementation checklist:
- [ ] Disable legacy provider webhook/callback endpoint with `precondition(false)` stub.
- [ ] Replace legacy provider identity field in `auth/me` output projection with generic `provider_*` fields.
- [ ] Update `api_group.xs` comment to provider-neutral description.
- [ ] Keep legacy identity column in user schema as nullable for historical rows; no active write paths remain.

Acceptance criteria:
- No active payment flow references any previous-provider-specific code path.

### P7-02 Remove legacy frontend dependencies and env keys
Status: `not_started`

Objective:
- Remove previous provider npm packages, env key references, and all disabled stub files.

Scope:
- `package.json`
- Frontend components and build config
- Disabled stub endpoint files from prior phases

Implementation checklist:
- [ ] Remove legacy provider npm packages from `package.json`.
- [ ] Remove any hardcoded provider publishable key or credential references from frontend files.
- [ ] Delete all `precondition(false)` stub files created in P6-01 and P7-01.
- [ ] Update legal copy in `src/components/DisclaimerContent.jsx` to reference the current active provider.

Acceptance criteria:
- App builds and runs without any legacy provider library. Zero legacy provider references in `src/`.

---

## Phase 8 - Test and Rollout

### P8-01 End-to-end sandbox test matrix execution
Status: `not_started`

Objective:
- Validate the full payment lifecycle in the active provider's sandbox environment.

Required scenarios:
- [ ] Successful player checkout and payment callback processing.
- [ ] Duplicate callback delivery is idempotent (no duplicate attempts or revenue).
- [ ] Winner confirmation triggers 90/10 payout to seller.
- [ ] Feud cancellation refunds all players.
- [ ] Dispute platform-retain path retains 100% on platform.
- [ ] Seller payout setup incomplete blocks feud publishing.
- [ ] Seller payout setup complete allows feud publishing and payout.
- [ ] Provider API key rotation: swap env var and verify no downtime.

Acceptance criteria:
- All scenarios pass with evidence links or test logs recorded in this section.

### P8-02 Production rollout and monitoring checklist
Status: `not_started`

Objective:
- Safely release the payment integration to production with rollback readiness.

Implementation checklist:
- [ ] Confirm all required `PAYMENT_PROVIDER_*` env vars are set in the production environment.
- [ ] Enable payment flow in staged rollout (feature flag or phased traffic).
- [ ] Monitor payment success rate, callback processing errors, payout success rate, and refund success rate.
- [ ] Keep rollback procedure documented for the first 48 hours post-launch.
- [ ] Verify no legacy provider env vars or SDK references remain active in production.

Acceptance criteria:
- No unresolved critical payment issues after the rollout monitoring window.

---

## Execution Log
Use this section to append timestamped implementation notes. Format: `YYYY-MM-DD HH:MM` - Step ID - summary of changes - evidence - remaining risk.

- `YYYY-MM-DD HH:MM` - Step ID - summary of changes - evidence - remaining risk

## Decisions Log
Use this section to capture provider and product decisions.

- `YYYY-MM-DD` - Decision - Rationale - Impacted steps

## Blockers
Use this section to track blockers and escalation owners.

- `YYYY-MM-DD` - Step ID - blocker description - owner - ETA
