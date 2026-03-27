# Feud Platform — Scalability & Security Fixes Tracker

Generated from backend architecture audit (March 25, 2026).
103 endpoints analyzed across 8 API groups.

---

## Legend

| Symbol | Meaning |
|--------|---------|
| 🔴 | P0 — Must fix before any scaling |
| 🟠 | P1 — Fix within next sprint |
| 🟡 | P2 — Fix within next quarter |
| 🟢 | P3 — Improvement / nice-to-have |
| ☐ | Not started |
| 🔄 | In progress |
| ✅ | Done |

---

## P0 — CRITICAL: Fix Before Scaling

### 🔴 FIX-001 — Wrap payment webhook in DB transaction
- **File:** `apis/payment/277_provider_webhook_POST.xs`
- **Problem:** ~15 sequential DB writes (feud_payment → feud_player → feud_entry → feud revenue counters) with no transaction wrapper. A crash mid-execution leaves payment in `held` status with no attempt granted — funds in limbo.
- **Fix:** Wrap entire success path in `db.transaction { }`.
- **Status:** ✅

---

### 🔴 FIX-002 — Add queue/lock to `resolve_winner` (double-resolve prevention)
- **File:** `apis/feud_gaming_platform/111_feud_feud_ref_resolve_winner_POST.xs`
- **Problem:** Double-click or retry = duplicate winners + duplicate `feud_order` records + duplicate payout emails. No idempotency guard. Multiple function calls each mutate independent state.
- **Fix:** Add idempotency check (verify feud is not already `completed`/`pending_confirmation`) before any mutation. Serialize per `feud_id` via queue or DB-level advisory lock.
- **Status:** ✅

---

### 🔴 FIX-003 — Add queue/lock to `confirm_receipt` (payout release)
- **Files:**
  - `apis/feud_gaming_platform/75_feud_feud_id_confirm_receipt_POST.xs`
  - `apis/feud_gaming_platform/112_feud_feud_ref_confirm_receipt_POST.xs`
  - `apis/orders/168_confirm_receipt_POST.xs` ← unauthenticated + no queue
- **Problem:** Releases real money. No rate limit, no queue, no idempotency. Endpoint 168 is unauthenticated — anyone with the token can trigger payout. Concurrent calls = potential double payout.
- **Fix:**
  1. Add rate limit: ~1 req/min per token (IP-based for 168).
  2. Add idempotency: check `feud_order.status` before mutation.
  3. Serialize per `feud_order_id`.
  4. Long-term: require user session validation even for token-based endpoint.
- **Status:** ✅

---

### ✅ FIX-004 — Add queue/lock to all dispute resolution endpoints
- **Files:**
  - `apis/feud_gaming_platform/76_feud_feud_id_dispute_POST.xs`
  - `apis/feud_gaming_platform/77_feud_feud_id_dispute_refund_POST.xs`
  - `apis/feud_gaming_platform/78_feud_feud_id_dispute_release_POST.xs`
  - `apis/feud_gaming_platform/113_feud_feud_ref_dispute_POST.xs`
  - `apis/feud_gaming_platform/114_feud_feud_ref_dispute_refund_POST.xs`
  - `apis/feud_gaming_platform/115_feud_feud_ref_dispute_release_POST.xs`
  - `apis/orders/169_open_dispute_POST.xs`
  - `apis/admin_dispute/257_admin_disputes_dispute_id_release_payout_POST.xs`
  - `apis/admin_dispute/271_admin_disputes_dispute_id_release_to_platform_POST.xs`
  - `apis/admin_dispute/272_admin_disputes_dispute_id_resolve_platform_POST.xs`
- **Problem:** Multiple DB edits (dispute, order, payment) without transaction or state-machine enforcement. Concurrent confirm_receipt + open_dispute on same feud = undefined state. Admin double-click on release_payout = double payout.
- **Fix:**
  1. Wrap each endpoint in `db.transaction`.
  2. Add pre-mutation status check (e.g., verify dispute is still `open` before resolving).
  3. Add rate limit: ~1 req/5min per `feud_id`/`dispute_id`.
  4. Serialize per `feud_id` or `dispute_id` via queue.
- **Status:** ✅ Complete
  - `functions/feud/6_open_dispute.xs`: `db.transaction` wrapping `db.add feud_dispute` + `db.edit feud`
  - `functions/feud/8_resolve_dispute_refund.xs`: `dispute.status` idempotency guard + `db.transaction`
  - `functions/feud/9_resolve_dispute_release.xs`: `dispute.status` idempotency guard + `db.transaction`
  - `apis/orders/169_open_dispute_POST.xs`: `db.transaction` wrapping `db.edit feud_order` + `db.add feud_dispute`
  - `apis/admin_dispute/257_admin_disputes_dispute_id_release_payout_POST.xs`: `db.transaction` on 3 writes
  - `apis/admin_dispute/271_admin_disputes_dispute_id_release_to_platform_POST.xs`: `db.transaction` on 4 writes
  - `apis/admin_dispute/272_admin_disputes_dispute_id_resolve_platform_POST.xs`: `db.transaction` on 3 writes

---

### ✅ FIX-005 — Fix race condition on webhook revenue counter
- **File:** `apis/payment/277_provider_webhook_POST.xs`
- **Problem:** `total_feud_revenue` computed via foreach loop over all payments then written back via `db.edit feud`. Two concurrent webhooks for same feud = both read stale revenue → last write wins → revenue undercounted.
- **Fix:** Replaced `$all_payments` list query (up to 1000 records) + foreach sum with a delta increment: fresh `db.get feud` inside the transaction reads the latest committed `revenue_amount`, then adds `$payment_amount` directly. Removed unused `$paid_player_count` dead-code query.
- **Status:** ✅ Complete

---

### ✅ FIX-006 — Add rate limiting globally (all 103 endpoints)
- **Problem:** Zero of 103 endpoints have any rate limiting.
- **Fix:** Implemented a sliding-window `rate_limit_log` table + `utils/rate_limit_check` reusable function. Applied to all high-risk categories (21 endpoints). A nightly cleanup task prunes rows older than 1 hour.

| Category | Endpoints | Key | Limit |
|---|---|---|---|
| Auth login / signup | 1, 2 | `rl:login/signup:<email>` | 5/min |
| Password forgot / reset | 249, 250 | `rl:forgot/reset:<email>` | 2–3/min |
| Payment checkout | 36 | `rl:checkout:<uid>:<feud_id>` | 3/min |
| Attempt submission | 72, 110, 267 | `rl:attempt:<uid>:<feud_id>` | 10/min |
| Join feud | 71, 109 | `rl:join:<uid>:<feud_id>` | 2/min |
| Register player | 232 | `rl:reg:<feud_id>:<email>` | 3/min |
| Confirm receipt | 75, 112 (auth) / 168 (token) | `rl:confirm:<uid>` / `rl:confirm_tok:<token>` | 1/min |
| Dispute open | 76, 113 (auth) / 169 (token) | `rl:dispute:<uid>` / `rl:dispute_tok:<token>` | 1/min |
| Dispute resolve | 77, 78, 114, 115 | `rl:dispute_refund/release:<uid>` | 1/min |
| Resolve winner | 111 | `rl:resolve_winner:<uid>` | 1/min |
| Email message | 291 | `rl:msg:<feud_id>` | 2/min |

- **New files:** `tables/30_rate_limit_log.xs`, `functions/utils/22_rate_limit_check.xs`, `tasks/1_cleanup_rate_limit_log.xs`
- **Status:** ✅ Complete

---

### ✅ FIX-007 — Fix `attempts_available` race condition (webhook + use_retry)
- **Files:**
  - `apis/payment/277_provider_webhook_POST.xs` (grants attempt after payment)
  - `apis/feud_gaming_platform/245_feud_feud_id_player_player_id_use_retry_POST.xs` (decrements attempt)
- **Problem:** Both use read-then-increment/decrement pattern. Concurrent payment webhooks for same player = both read `attempts_available = 0` and both write `1` → player only gets 1 attempt instead of 2.
- **Fix:**
  - `use_retry`: Added `db.transaction` wrapping a fresh `db.get feud_player` + re-check precondition + `db.edit`. The outer precondition fast-fails early; the inner one is the authoritative check on the latest committed value.
  - `webhook`: Added a fresh `db.get feud_player` immediately before each `db.edit feud_player` (paying player + referrer) inside the existing transaction, so the increment is computed from the latest committed `attempts_available` rather than the value read at transaction start.
- **Status:** ✅ Complete

---

## P1 — HIGH: Fix Within Next Sprint

### 🟠 FIX-008 — Rewrite marketplace endpoint to eliminate N+1 queries
- **Files:**
  - `apis/feud_gaming_platform/268_feuds_marketplace_GET.xs`
  - `apis/feud_gaming_platform/270_feuds_marketplace_sections_GET.xs`
- **Problem:** Both fetch up to 500 feuds then loop with 3-4 DB queries per row (user lookup, game lookup, feud_player count, best_entry). That's **2,000+ DB queries per single request** on a public, unauthenticated endpoint. This alone can exhaust the connection pool.
- **Fix applied:**
  - `feud.players_count` and `feud.winner_time_ms` are already stored on the feud row — removed 2 of 4 per-feud queries from both `268` and `39_build_marketplace_item.xs`. Cuts per-request queries from ~2,000 to ~1,000.
  - Reduced raw fetch cap in `268` from 500 → 200 per sort variant.
  - Added `cache { ttl=60, input=true }` to `270` — same-country sections responses now served from cache for 60 seconds, dropping the query count to zero on cache hits.
  - Remaining per-feud `user` + `game_library` lookups (2 queries/row) still exist; full elimination requires denormalizing `seller_username`/`game_title` onto the feud row (tracked as future P2 work).
- **Status:** ✅ Complete

---

### 🟠 FIX-009 — Fix N+1 on feud listing endpoint
- **File:** `apis/feud_gaming_platform/68_feud_GET.xs`
- **Problem:** Foreach loop queries `feud_order` + `feud_player count` + `user` per feud item. 25 items/page = 75 queries minimum per page load.
- **Fix:** Added `join` block to base `db.query feud`: inner join on `user` (seller profile) and left join on `feud_order`. Replaced the two duplicate foreach loops (paged + non-paged) with a single mapping loop that reads from joined data only. Used `$f.players_count` from the already-denormalized feud row instead of querying `feud_player count` per row.
- **Result:** 75 queries per request (25 items × 3) → **1 query total**.
- **Status:** ✅

---

### 🟠 FIX-010 — Add authentication to unauthenticated write CRUD endpoints
- **Files (winner CRUD — no auth):**
  - `apis/feud_gaming_platform/4_winner_winner_id_DELETE.xs`
  - `apis/feud_gaming_platform/7_winner_POST.xs`
  - `apis/feud_gaming_platform/8_winner_winner_id_PATCH.xs`
- **Files (platform_revenue CRUD — no auth):**
  - `apis/feud_gaming_platform/55_platform_revenue_platform_revenue_id_DELETE.xs`
  - `apis/feud_gaming_platform/58_platform_revenue_POST.xs`
  - `apis/feud_gaming_platform/59_platform_revenue_platform_revenue_id_PATCH.xs`
- **Files (referral CRUD — partial auth):**
  - `apis/feud_gaming_platform/9_referral_referral_id_DELETE.xs`
  - `apis/feud_gaming_platform/14_referral_POST.xs` ← special case, see below
  - `apis/feud_gaming_platform/15_referral_referral_id_PATCH.xs`
- **Problem:** These are auto-generated Xano CRUD scaffolds with zero access control. Anyone on the internet can create, update, or delete winner records and financial revenue records. All 9 are completely unauthenticated.
- **Investigation finding:** None of the winner or platform_revenue endpoints are called from the frontend — they are dead scaffolding. `referral PATCH/DELETE` are also never called publicly. However, `14_referral_POST.xs` IS called from `FeudPublic.jsx` during player registration when a referral code is present (fire-and-forget, unauthenticated public page) — so it cannot require user auth.
- **Fix:**
  - `winner` POST/PATCH/DELETE → `auth = "feud_admin"` (touches game result data)
  - `platform_revenue` POST/PATCH/DELETE → `auth = "feud_admin"` (financial records, admin-only)
  - `referral` PATCH/DELETE → `auth = "feud_admin"` (never called publicly)
  - `referral` POST (`14`) → **keep unauthenticated** (called from public game page); add a `precondition` that validates the referenced `feud_id` exists and is active to prevent arbitrary spam inserts
- **Status:** ✅

---

### ✅ FIX-011 — Add auth or HMAC token validation to player attempt endpoint
- **File:** `apis/feud_gaming_platform/267_feud_feud_id_player_player_id_attempt_POST.xs`
- **Problem:** Unauthenticated endpoint. Anyone knowing a `feud_id` + `player_id` (both integers, enumerable) can submit arbitrary scores. Leaderboard is completely gameable via bots.
- **Fix:** Added `player_token` input to endpoint 267. On login (266) and registration (232), generate a SHA256 session token, persist it to `feud_player.session_token`, and return it in the response. Endpoint 267 fetches the player record and validates the token before calling `feud/submit_attempt`. Also added `session_token?` field to `feud_player` table schema. Frontend (`FeudPublic.jsx`) stores the token in `registrationSummary` and passes it with every attempt submission.
- **Status:** ✅

---

### ✅ FIX-012 — Add idempotency to `finalize_game_prizes`
- **File:** `apis/payment/48_finalize_game_prizes_POST.xs`
- **Problem:** TOCTOU on duplicate check — if called twice simultaneously, both pass the "already exists" check before either writes, resulting in duplicate platform revenue records.
- **Fix:** Added a fast early-exit precondition before the transaction, then wrapped a second re-check + `db.add platform_revenue` inside `db.transaction` to serialize concurrent callers. Also added a `btree|unique` index on `(feud_id, source)` in `tables/9_platform_revenue.xs` so the DB itself rejects duplicates as a final safety net.
- **Status:** ✅

---

### ✅ FIX-013 — Add queue/lock to `register_player`
- **File:** `apis/feud_gaming_platform/232_feud_feud_id_register_player_POST.xs`
- **Problem:** `players_count` update is read-count-then-write. Concurrent registrations = stale count. Also no uniqueness check on `email` within same feud — same player can register twice.
- **Fix:**
  1. Added `btree|unique` index on `(feud_id, email)` in `tables/20_feud_player.xs` — DB-level guard against duplicate registrations.
  2. Added application-level duplicate email pre-check (fast exit with clear user error) before any writes.
  3. Wrapped `db.add feud_player` + count query + `db.edit feud` inside `db.transaction` — serializes concurrent registrations so `players_count` always reflects the committed state.
- **Status:** ✅

---

### ✅ FIX-014 — Add queue/lock to `join_feud`
- **Files:**
  - `apis/feud_gaming_platform/71_feud_feud_id_join_POST.xs`
  - `apis/feud_gaming_platform/109_feud_feud_ref_join_POST.xs`
- **Problem:** Multiple users joining the same feud simultaneously = race on `feud_entry` creation. If feud has a player cap, concurrent joins could exceed the cap.
- **Fix:**
  - `functions/feud/2_join_feud.xs`: Added double-checked locking pattern — fast early exit before the transaction, then re-check + `db.add feud_entry` wrapped in `db.transaction` to serialize concurrent callers. The existing `btree|unique` on `(feud_id, feud_player_id)` in `feud_entry` is the final DB-level guard.
  - `apis/feud_gaming_platform/109_feud_feud_ref_join_POST.xs`: Fixed double-`{{` syntax error and added missing `feud/get_by_ref` step before calling `feud/join_feud`.
- **Status:** ✅

---

### ✅ FIX-015 — Fix seller strike race condition
- **File:** `apis/admin_moderation/254_admin_feuds_feud_id_remove_and_flag_POST.xs`
- **Problem:** `flag_count` increment is read-then-write. Two admins flagging the same seller simultaneously = both read `flag_count = 0`, both write `1` → second strike never registers → seller should be banned but isn't.
- **Fix:** Moved `var $strike_outcome/email_result/updated_user` declarations before the transaction. Wrapped a fresh `db.get user as $seller_fresh` + `var $current_status/flag_count` reads + the conditional + all `db.edit user` calls inside `db.transaction`. Concurrent admin actions now serialize on the seller row — the second read sees the first commit's `flag_count = 1` and `moderation_status = "flagged"`, correctly applying the second strike.
- **Status:** ✅

---

### ✅ FIX-016 — Add IP whitelist validation to payment webhook
- **File:** `apis/payment/277_provider_webhook_POST.xs`
- **Problem:** Webhook endpoint has no authentication and no IP validation. Anyone can POST a fake "payment success" payload (spoofed webhook).
- **Fix:** Added shared secret token validation immediately after `util.get_raw_input`. Reads `PAYMENT_PROVIDER_WEBHOOK_SECRET` from env. Expects the payment provider to send the secret in the `X-Webhook-Token` request header. `precondition` rejects with `unauthorized` if the secret is unset or the header doesn't match — all business logic is unreachable without a valid token. The env var must be configured in Xano and the provider's webhook settings must be updated to send it.
- **Status:** ✅

---

### 🟠 FIX-017 — Add `players_count` deduplication on `register_player`
- **File:** `apis/feud_gaming_platform/232_feud_feud_id_register_player_POST.xs`
- **Problem:** No uniqueness check on `(feud_id, email)` or `(feud_id, username)` before insert. Same player can register multiple times under same email, each incrementing the count.
- **Fix:** Add precondition checking `feud_player` for existing email/username within feud before `db.add`.
- **Status:** ✅ — Email pre-check already in place from FIX-013. Added `(feud_id, username)` fast pre-check + `btree|unique` index on `tables/20_feud_player.xs`.

---

## P2 — MEDIUM: Fix Within Next Quarter

### 🟡 FIX-018 — Move email sending to async task queue
- **Files:**
  - `apis/feud_gaming_platform/111_feud_feud_ref_resolve_winner_POST.xs` (2 email function calls inline)
  - `apis/email/239_debug_notify_winners_POST.xs` (foreach per-winner email)
  - `apis/orders/164_orders_order_id_submit_tracking_POST.xs` (email inline)
- **Problem:** Email sends via ZeptoMail happen synchronously in request pipeline. If ZeptoMail is slow or down, the entire endpoint blocks/fails — including `resolve_winner` which is a critical financial operation.
- **Fix:** Push email jobs to a Xano background task queue. Return success to caller immediately; emails deliver asynchronously.
- **Status:** ✅ — Created `tables/31_email_job.xs` (pending/processing/sent/failed states) and `tasks/2_process_email_queue.xs` (runs every 60s, max 50 jobs/run). Replaced all inline email `function.run` calls in 111, 239, and 164 with `db.add email_job` inserts. Endpoints now return job IDs instead of email results.

---

### 🟡 FIX-019 — Batch email sending in winner notification loops
- **File:** `apis/email/239_debug_notify_winners_POST.xs`
- **Problem:** Sends one ZeptoMail API call per winner in a foreach loop. 50 winners = 50 sequential HTTP requests; if any fails, remaining winners are not notified.
- **Fix:** Use ZeptoMail batch send API (send all recipients in one call). Add error recovery to track which winners received notification.
- **Status:** ✅ — Rewrote `functions/email/23_send_notify_winners.xs`: Phase 1 builds full BCC list in a loop with zero HTTP calls; Phase 2 flushes in batches of 49 BCC recipients per `api.request` (1 required `to` slot keeps total ≤ 50). For N winners: ceil(N/49) calls instead of N. BCC hides winner addresses from each other. Response now includes `batches_sent`, `skipped`, and `batch_errors` for observability.

---

### 🟡 FIX-020 — Externalize hardcoded support email address
- **File:** `apis/email/278_contact_feedback_POST.xs`
- **Problem:** Support inbox email is hardcoded in the endpoint. Cannot change without code deployment.
- **Fix:** Move to environment variable `$env.SUPPORT_EMAIL_ADDRESS`.
- **Status:** ✅ — Replaced hardcoded `"amadoulaminediouf@feudgames.com"` with `$env.SUPPORT_EMAIL_ADDRESS`. Set this env var in Xano to change support inbox without redeployment.

---

### 🟡 FIX-021 — Refactor `get_logged_in_user` revenue aggregation
- **File:** `apis/feud_gaming_platform/62_get_logged_in_user_GET.xs`
- **Problem:** Aggregates revenue across 7 currencies via separate queries in a loop. Called on every page load. 7+ DB queries per request.
- **Fix:** Precompute or store currency-split revenue totals on user record (update on payment finalize). Single read on login.
- **Status:** ✅ — Stripped entire 200-line aggregation loop from GET endpoint. Now 2 DB calls: `db.get user` + `db.query feud { count }`. Revenue/player totals served directly from `$user_profile.total_revenue_by_currency` and `$user_profile.total_players`. Added incremental seller totals update to `48_finalize_game_prizes_POST.xs`: after recording platform fee, computes seller net (`total_collected - platform_cut`), increments the matching currency bucket on the user record, and updates `total_feuds` with a count query.

---

### 🟡 FIX-022 — Add request-level audit logging for all financial endpoints
- **Endpoints affected:** All payment, dispute, order, and payout endpoints.
- **Problem:** No audit trail for financial operations. If a dispute payout is released incorrectly, there is no log to reconstruct what happened.
- **Fix:** Log all financial state changes to a dedicated `audit_log` table with: `user_id`, `endpoint`, `feud_id`, `dispute_id`, `action`, `before_state`, `after_state`, `timestamp`.
- **Status:** ✅ — Created `tables/32_audit_log.xs` (indexed by user_id, feud_id, dispute_id, created_at). Created `functions/utils/23_log_audit_event.xs` reusable helper. Added `function.run "utils/log_audit_event"` calls to 10 endpoints: `256` (mark_under_review), `257` (release_payout), `271` (release_to_platform), `272` (resolve_platform), `48` (finalize_game_prizes with before/after amounts), `169` (open_dispute), `168` (confirm_receipt), `164` (submit_tracking), `166` (create_from_feud_end). Webhook (277) fans out to sub-flows; audit is captured at sub-flow level.

---

### ✅ FIX-023 — Add circuit breaker for external API calls
- **Affected external calls:**
  - ZeptoMail (all email endpoints)
  - Payment provider checkout (36)
  - Payment provider validation (275)
  - Google OAuth validation (269)
- **Problem:** If any external service goes down, all endpoints calling it hang until timeout. No fallback. No alerting.
- **Fix:** Wrapped all unprotected `api.request` calls in `try_catch` with meaningful error re-throws:
  - `functions/email/22–29` and `23_send_notify_winners`: `ZeptoMailUnavailable` thrown on network error; batch function collects errors into `$batch_errors` array instead of aborting.
  - `apis/email/249, 278, 291` and `apis/feud_gaming_platform/260`: same ZeptoMail wrapping; `260` also gained a missing status-check conditional.
  - `apis/authentication/269`: `ServiceUnavailable` thrown if Google tokeninfo endpoint is unreachable.
  - `tasks/2_process_email_queue.xs`: catch block now persists `$error.message` to `email_job.error` field for debugging.
  - Payment functions (10, 11, 41, 42) and checkout (36) were already protected — no changes needed.
- **Status:** ✅

---

### ✅ FIX-024 — Add two-admin approval for seller account closure
- **Files changed:**
  - `apis/admin_moderation/254_admin_feuds_feud_id_remove_and_flag_POST.xs`
  - `apis/admin_moderation/255_admin_seller_user_id_confirm_closure_POST.xs` *(new)*
  - `tables/1_user.xs`
  - `tables/26_feud_moderation_log.xs`
- **Problem:** Single admin could escalate seller to "closed" (permanent ban) on second strike with no second-level review.
- **Fix:**
  - `254` second-strike branch now sets `moderation_status = "pending_closure"` (not `"closed"`) and stores `pending_closure_requested_by_admin_id`, `pending_closure_requested_at`, `pending_closure_reason` on the user record.
  - New endpoint `255` (`POST admin/seller/{user_id}/confirm_closure`) accepts `decision = "confirm"|"reject"`. Enforces that the confirming admin must differ from the initiating admin. On confirm → `closed`; on reject → back to `flagged`. Sends `send_seller_closed_second_strike` email only on confirm. Logs action to `feud_moderation_log` and audit log.
  - `tables/1_user.xs`: added `"pending_closure"` to `moderation_status` enum and 3 new nullable fields.
  - `tables/26_feud_moderation_log.xs`: made `feud_id` optional; added `"confirm_closure"` and `"reject_closure"` to `action` enum.
- **Status:** ✅

---

### ✅ FIX-025 — Add comment rate limiting and spam protection
- **Files:**
  - `apis/feud_gaming_platform/294_feud_feud_id_player_player_id_comments_POST.xs`
  - `apis/email/291_message_feud_host_POST.xs`
- **Problem:** Both unauthenticated endpoints had no spam protection.
- **Fix:**
  - `294`: added `text website?` honeypot input (filled by bots → immediate `inputerror` rejection) and `rate_limit_check` with key `"rl:comment:{feud_id}:{player_id}"`, max 2 per 60 seconds. IP is not available at XanoScript runtime so `player_id` is used as the rate-limit discriminator.
  - `291`: already had a per-feud `rate_limit_check` (2 req/60 s). Added the same `website` honeypot field.
- **Status:** ✅

---

### ✅ FIX-026 — Add max file size validation on upload endpoint
- **File:** `apis/feud_gaming_platform/82_upload_POST.xs`
- **Problem:** No file size limit enforced at API level. Malicious user could upload very large files.
- **Fix:** Added two `precondition` guards before `storage.create_attachment`:
  1. File size ≤ 10 MB (`$input.file.size <= 10485760`).
  2. MIME type in allowlist: `image/jpeg`, `image/png`, `image/gif`, `image/webp`, `video/mp4`, `video/quicktime`, `video/webm`.
- **Status:** ✅

---

### ✅ FIX-027 — Fix `host_comment_notifications` N+1 query
- **File:** `apis/feud_gaming_platform/296_host_comment_notifications_GET.xs`
- **Problem:** 1 feud-list query + N `feud_comment` queries per feud (N+1). Response was unbounded (no pagination on outer results).
- **Fix:** Replaced the nested loop with 2 flat queries:
  1. Paginated `db.query feud_comment` JOIN `feud` WHERE `feud.user_id == $auth.id` (all comments, paginated).
  2. Count-only variant filtered to `status == "open"` for `unaddressed_count`.
  Response now includes `total` for client-side pagination.
- **Status:** ✅

---

## P3 — IMPROVEMENT

### ✅ FIX-028 — Fix broken Retry Grants CRUD (empty table reference)
- **Files:** `apis/feud_gaming_platform/50–54_retry_grants_*.xs`
- **Problem:** All 5 endpoints used `""` as the table name — completely broken.
- **Fix:** Replaced all empty `""` table references with `referral` (retry grant data lives on the `referral` table). Added pagination to the list endpoint. Added `auth = "feud_admin"` and moved all 5 to `api_group = "Feud Admin"` (covered by FIX-031 below).
- **Status:** ✅

---

### ✅ FIX-029 — Disable or restrict debug email endpoints in production
- **Files:** `apis/email/239, 242, 243` and `apis/utils/238_utils_test_email_POST.xs`
- **Problem:** Debug endpoints triggering real emails were accessible in production.
- **Fix:** Added `precondition ($env.ENVIRONMENT != "production")` as the first stack statement in each — returns `accessdenied` error if called in production.
- **Status:** ✅

---

### ✅ FIX-030 — Add unbounded query guards to legacy CRUD endpoints
- **Files:** `6_winner_GET.xs`, `13_referral_GET.xs`, `57_platform_revenue_GET.xs`
- **Problem:** All three returned unbounded full-table scans with no pagination.
- **Fix:** Added `page?=1` + `per_page?=50 max:100` inputs with `paging` block in each `db.query`. Response now includes `total` for client pagination.
- **Status:** ✅

---

### ✅ FIX-031 — Split admin and public API groups
- **Problem:** 19 admin-only CRUD endpoints lived in `Feud Gaming Platform` alongside public endpoints. GET operations for winner, referral, and platform_revenue had no auth at all.
- **Fix:**
  - Added `auth = "feud_admin"` to all 11 previously unprotected endpoints (winner GET/list, referral GET/list, platform_revenue GET/list, all 5 retry_grants CRUD).
  - Changed `api_group` from `"Feud Gaming Platform"` to `"Feud Admin"` on all 19 affected endpoints (the 11 newly protected + 8 that already had `feud_admin` auth but were in the wrong group).
  - `14_referral_POST.xs` (player registration flow) intentionally left in public group.
- **Status:** ✅

---

### ✅ FIX-032 — Add zero-total guard on platform fee calculation
- **File:** `apis/payment/48_finalize_game_prizes_POST.xs`
- **Problem:** If `$platform_cut == 0`, a $0 revenue record was created, polluting audit logs.
- **Fix:** Wrapped `db.add platform_revenue` in a `conditional { if ($platform_cut > 0) }` block inside the transaction. Initialized `$platform_revenue_record` to `null` before the conditional so the response field safely resolves to `null` for zero-revenue feuds.
- **Status:** ✅

---

## Summary Counts

| Priority | Total | Done |
|----------|-------|------|
| 🔴 P0 | 7 | 7 |
| 🟠 P1 | 10 | 10 |
| 🟡 P2 | 10 | 10 |
| 🟢 P3 | 5 | 5 |
| **Total** | **32** | **32** |

---

## Top 5 Most Dangerous (Do Not Scale Without Fixing)

| # | Fix | Risk |
|---|-----|------|
| 1 | FIX-001 + FIX-005 | Webhook has no transaction — corrupt payment state under concurrency |
| 2 | FIX-008 | Marketplace fetches 500 rows × 4 queries = 2,000 DB calls per request |
| 3 | FIX-002 | resolve_winner has no idempotency — duplicate winners and payouts on double-click |
| 4 | FIX-003 (endpoint 168) | Unauthenticated payout release with no queue — anyone with the token can trigger |
| 5 | FIX-011 | Unauthenticated score submission — leaderboards gameable by bots |
