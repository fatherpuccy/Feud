# FEUD Pivot Data Model and Rules (Marketplace Feuds)

This document defines the initial data model, enums, and constraints for the
FEUD marketplace pivot (single-winner, item-based feuds). Identity verification
is removed. All fields and rules are ASCII-only.

## Global Constants
- DEFAULT_CURRENCY: USD
- PLATFORM_FEE_PERCENT: 6
- PLAY_WINDOW_HOURS: 24

## Core Entities

### UserProfile
Required at signup.
- id (uuid/int)
- first_name (string, required)
- last_name (string, required)
- username (string, required, unique)
- email (string, required, unique)
- phone (string, required)
- country_of_residence (string, required)
- address_line1 (string, required)
- address_line2 (string, optional)
- city (string, required)
- state_region (string, required)
- postal_code (string, required)
- stripe_account_id (string, optional; required to receive seller payouts)
- created_at (datetime)
- updated_at (datetime)

### GameLibrary
Admin-managed list of games.
- id
- title
- description
- thumbnail_url
- play_url
- status (enum: active, inactive)
- created_at
- updated_at

### Feud
A seller-created listing that uses a chosen game.
- id
- seller_user_id (FK -> UserProfile)
- title (string, required)
- description (string, required)
- item_media (array of file objects/urls)
- game_id (FK -> GameLibrary)
- start_time (datetime, required to publish)
- end_time (datetime, computed = start_time + PLAY_WINDOW_HOURS)
- entry_fee_amount (decimal)
- entry_fee_currency (string, default "usd")
- platform_fee_percent (decimal, default 6)
- status (enum: draft, scheduled, active, ended, pending_confirmation, completed, cancelled, disputed, refunded)
- winner_user_id (FK -> UserProfile, nullable)
- winner_time_ms (int, nullable)
- created_at
- updated_at

### FeudEntry
Tracks a user joining a feud (one entry per user per feud).
- id
- feud_id (FK -> Feud)
- user_id (FK -> UserProfile)
- payment_id (FK -> FeudPayment)
- status (enum: pending_payment, paid, refunded, cancelled)
- best_time_ms (int, nullable)
- best_attempt_id (FK -> FeudAttempt, nullable)
- created_at
- updated_at

### FeudAttempt
Stores each attempt; only best_time_ms counts.
- id
- feud_id (FK -> Feud)
- user_id (FK -> UserProfile)
- entry_id (FK -> FeudEntry)
- time_ms (int, required, > 0)
- submitted_at (datetime)

### FeudPayment (Escrow Ledger)
Tracks money movement for a feud entry.
- id
- feud_id (FK -> Feud)
- entry_id (FK -> FeudEntry)
- user_id (FK -> UserProfile)
- amount_usd (decimal, default 6.00)
- status (enum: authorized, held, released, refunded, failed)
- provider (string, default: stripe_connect)
- provider_ref (string)
- created_at
- updated_at

### FeudPayout (Seller Release)
- id
- feud_id (FK -> Feud)
- seller_user_id (FK -> UserProfile)
- total_collected_usd (decimal)
- platform_fee_usd (decimal)
- seller_amount_usd (decimal)
- status (enum: pending, released, failed)
- provider (string, default: stripe_connect)
- provider_ref (string)
- created_at
- updated_at

### FeudDispute
Opened by winner if item not delivered or dispute raised.
- id
- feud_id (FK -> Feud)
- winner_user_id (FK -> UserProfile)
- reason (string)
- status (enum: open, under_review, resolved_refund, resolved_release)
- resolution_notes (string)
- created_at
- updated_at

## Derived / Computed Fields
- Feud.end_time = Feud.start_time + PLAY_WINDOW_HOURS
- Feud.total_collected_usd = sum(FeudPayment.amount_usd where status in [held, released])
- FeudEntry.best_time_ms = min(FeudAttempt.time_ms for that entry)
- Feud.winner_user_id = user with lowest best_time_ms after end_time

## Constraints and Rules

### Lifecycle
- A Feud is publishable when start_time is set and game_id is valid.
- status transitions:
  - draft -> scheduled (start_time set)
  - scheduled -> active (now >= start_time)
  - active -> ended (now >= end_time)
  - ended -> pending_confirmation (winner computed)
  - pending_confirmation -> completed (winner confirms receipt and payout succeeds)
  - pending_confirmation -> disputed (winner opens dispute)
  - disputed -> refunded (admin resolves to refund)
  - disputed -> completed (admin resolves to release payout)

### Cancelation
- Seller can cancel only if now < start_time and status in [draft, scheduled].
- Cancellation triggers full refunds for all paid entries.

### Entry / Attempts
- Users can join only if status == active.
- One FeudEntry per user per Feud.
- Multiple FeudAttempt records allowed.
- Best attempt only: best_time_ms is the minimum time_ms for that entry.

### Winner Selection
- Single winner selected after end_time.
- Winner = lowest best_time_ms among paid entries.
- Tie-breaker (proposed): earliest submitted_at of the best attempt.

### Payments, Escrow, and Refunds
- Entry fee is collected and held by the platform.
- On winner confirmation: release 94% to seller, keep 6% platform fee.
- On dispute resolved to refund: refund 100% of entry fee to all paid entrants.

## Relationships (Summary)
- UserProfile (seller) 1..* Feud
- Feud 1..* FeudEntry
- FeudEntry 1..* FeudAttempt
- Feud 1..* FeudPayment (via entries)
- Feud 0..1 FeudPayout
- Feud 0..1 FeudDispute
- Feud 1..1 GameLibrary

## Notes
- This is the baseline spec; adjust statuses if your backend requires stricter
  state machines.
- Dispute/refund flow depends on payment provider capabilities. We will use
  Stripe Connect for escrow, payout, and refunds.
