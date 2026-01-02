# FEUD Frontend Architecture (Marketplace Pivot)

This document defines the new frontend page structure, routes, and API
dependencies for the feud marketplace pivot.

## Routes
- `/` (Feuds marketplace landing)
- `/feuds` (Feuds list with filters/search)
- `/feud/:id` (Feud detail page + join/play flow)
- `/feud/:id/play` (Play iframe view, optional modal alternative)
- `/feud/:id/confirm` (Winner confirmation + dispute CTA)
- `/create` (Create Feud flow for sellers)
- `/dashboard` (Seller dashboard: listings, payouts, status)
- `/profile` (Buyer profile: entries, best times, referrals, retries)
- `/login`, `/signup` (Auth)
- `/contact`, `/disclaimer` (Static)

## Page Responsibilities

### Marketplace Landing (`/`)
- Highlights active and upcoming feuds.
- CTA to create a feud and to browse.
- Shows short explanation of 24 hour window and single winner.
- API: `GET /feud` with status filters.

### Feuds List (`/feuds`)
- Search and filter (status, game, seller).
- API: `GET /feud`, `GET /game_library` for filter options.

### Feud Detail (`/feud/:id`)
- Item media gallery, description, seller info, time remaining.
- CTA: Join (purchase) and Play when active.
- API: `GET /feud/:id`, `GET /feud/:id/leaderboard`.
- Payment: `POST /payment_checkout` -> client_secret -> Stripe UI.
- Live best score refreshes every 30 seconds while the feud is active.

### Play (`/feud/:id/play`)
- Embedded game iframe using game_library.play_url.
- Submits attempts via `POST /feud/:id/attempt`.

### Winner Confirmation (`/feud/:id/confirm`)
- Winner-only UI.
- Confirm receipt: `POST /feud/:id/confirm_receipt`.
- Dispute: `POST /feud/:id/dispute`.

### Create Feud (`/create`)
- Form: title, description, media, start time, game selection.
- API: `GET /game_library`, `POST /feud`.

### Seller Dashboard (`/dashboard`)
- List of seller feuds with statuses, payouts.
- API: `GET /feud?seller_user_id=<auth.id>`.

### Profile (`/profile`)
- Buyer history, best attempts, retries, referrals.
- API: `GET /feud_entry` and referral endpoints (to be added).

## Component Replacements
- `GameCard` -> `FeudCard`
- `AttemptResultPopup` -> `FeudAttemptResult`
- `Games` page -> `Feuds` list page
- `Landing` -> Marketplace landing

## Data Flow Notes
- All attempts are recorded; only best attempt is surfaced.
- Referrals grant retries after first successful paid entry.
- Disputes and payout actions are winner/admin only.
