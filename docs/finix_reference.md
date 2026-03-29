# Finix Payment Processor — Feud Reference

> This document is scoped to Feud's payment requirements. It covers only the Finix APIs,
> flows, and webhook events that are directly relevant to the Feud platform's payment
> implementation tracker (`docs/payment_implementation_tracker.md`).
>
> **Provider-agnostic rule:** All code outside the 6 provider-wrapper files must use
> `provider_*` field names and `PAYMENT_PROVIDER_*` env vars — never Finix brand names.

---

## Table of Contents

1. [Authentication & API Basics](#1-authentication--api-basics)
2. [Key Resources Overview](#2-key-resources-overview)
3. [Seller Onboarding (Merchant Provisioning)](#3-seller-onboarding-merchant-provisioning)
4. [Buyer / Player Identity & Card Tokenization](#4-buyer--player-identity--card-tokenization)
5. [Accepting Payments (Charges)](#5-accepting-payments-charges)
6. [Refunds & Cancellation Paybacks](#6-refunds--cancellation-paybacks)
7. [Winner Payouts (Bank Payouts)](#7-winner-payouts-bank-payouts)
8. [Disputes (Chargebacks)](#8-disputes-chargebacks)
9. [Webhooks](#9-webhooks)
10. [Webhook Events Reference](#10-webhook-events-reference)
11. [Error Handling](#11-error-handling)
11. [Error Handling](#11-error-handling)
12. [Feud Tracker → Finix API Mapping](#12-feud-tracker--finix-api-mapping)
13. [Schema Field Mapping](#13-schema-field-mapping)

---

## 1. Authentication & API Basics

### Base URLs

| Environment | Base URL |
|---|---|
| Sandbox | `https://finix.sandbox-payments-api.com` |
| Production | `https://finix.payments-api.com` |

### Required Headers

Every API request must include:

```
Content-Type: application/json
Finix-Version: 2022-02-01
Authorization: Basic <Base64(username:password)>
```

### Authentication

Finix uses **HTTP Basic Authentication (RFC7617)**.

Steps to build the `Authorization` header:
1. Combine `username` and `password` with a colon: `USsRhsHYZGBPnQw8CByJyEQW:8a14c2f9-d94b-4c72-8f5c-a62908e5b30e`
2. Base64-encode the combined string.
3. Prepend `Basic `: `Authorization: Basic VVNzUmhzSFlaR0JQ...`

cURL shorthand: `-u USsRhsHYZGBPnQw8CByJyEQW:8a14c2f9-d94b-4c72-8f5c-a62908e5b30e`

### Creating API Keys

1. Navigate to **Developers > API Keys** in the Finix Dashboard.
2. Click **Create API Key** and enter a Display Name.
3. Store the `username` (stable) and `password` (shown once) securely.

> API Keys are environment-specific. Sandbox keys cannot be used in production and vice versa.

### API Key Roles

| Role | Access Level |
|---|---|
| `ROLE_PLATFORM` | All Applications and Merchants (Finix Core customers). Highest access. |
| `ROLE_PARTNER` | One Application and all its Merchants (Finix Flex customers). |
| `ROLE_MERCHANT` | Single Merchant only. Intended for sellers. |

Feud's backend will use **`ROLE_PARTNER`** credentials for all platform-level operations.

### Amount Representation

All monetary amounts are in **cents** (integers). `$150.00 = 15000`.

### Environment Variable Names (Feud convention)

```
PAYMENT_PROVIDER_API_KEY       # username:password string
PAYMENT_PROVIDER_API_BASE_URL  # base URL for sandbox or production
PAYMENT_PROVIDER_SITE_ID       # Finix Application ID
```

---

## 2. Key Resources Overview

| Resource | Description |
|---|---|
| `Identity` | Represents a person or business. Can be a seller (`SELLER`), buyer (`BUYER`), or recipient (`RECIPIENT`). |
| `Payment Instrument` | A tokenized bank account or payment card linked to an Identity. |
| `Merchant` | Created from a seller or recipient Identity. Must be `APPROVED` before processing payments. |
| `Transfer` | Represents all money movement: `DEBIT` (charge), `REVERSAL` (refund), `CREDIT` (payout). |
| `Dispute` | A chargeback filed by a buyer with their card issuer. |
| `Settlement` | A payout calculation grouping Transfers owed to a Merchant. States: `PENDING` → `AWAITING_APPROVAL` → `APPROVED`. |
| `Webhook` | An HTTP endpoint subscription receiving real-time event notifications. |

---

## 3. Seller Onboarding (Merchant Provisioning)

Corresponds to tracker steps **P1-xx**.

### Overview

A seller must go through 3 steps before they can receive payouts:
1. Create a seller `Identity`
2. Associate a bank account `Payment Instrument` with that Identity
3. Provision a `Merchant` from that Identity and wait for approval

> **Feud onboarding assumption:** All Feud sellers are treated as **solo individuals** (`INDIVIDUAL_SOLE_PROPRIETORSHIP`). No business information is collected or required. The top-level `"type"` field is always `"BUSINESS"` as required by Finix — this is a Finix API convention, not a business-entity requirement.

### Step 1 — Create Seller Identity

```
POST /identities
```

```json
{
  "type": "BUSINESS",
  "identity_roles": ["SELLER"],
  "entity": {
    "first_name": "Jane",
    "last_name": "Doe",
    "email": "jane.doe@example.com",
    "phone": "7145677895",
    "dob": { "day": 27, "month": 5, "year": 1994 },
    "personal_address": {
      "line1": "741 Douglass St",
      "line2": "Apartment 7",
      "city": "San Mateo",
      "region": "CA",
      "postal_code": "94114",
      "country": "USA"
    },
    "business_type": "INDIVIDUAL_SOLE_PROPRIETORSHIP",
    "tax_id": "123456789",
    "annual_card_volume": 1200000,
    "has_accepted_credit_cards_previously": false,
    "default_statement_descriptor": "Jane Doe",
    "max_transaction_amount": 120000,
    "mcc": "7999",
    "url": "https://www.feudapp.com"
  },
  "tags": {
    "feud_user_id": "123"
  }
}
```

**Fields collected from the Feud user during onboarding:** `first_name`, `last_name`, `email`, `phone`, `dob`, `personal_address`, `tax_id` (SSN).

Key response field: `id` → store as `provider_consumer_id` on the `user` record.

### Step 2 — Associate Bank Account (Payment Instrument)

```
POST /payment_instruments
```

```json
{
  "identity": "<identity_id>",
  "account_number": "0004111111111111",
  "bank_code": "021000021",
  "type": "BANK_ACCOUNT",
  "account_type": "CHECKING",
  "name": "Jane Doe",
  "currency": "USD"
}
```

Use `CHECKING` or `SAVINGS` — personal account types only, no business account types.

Key response field: `id` → store as `provider_payout_destination_id` on the relevant record.

### Step 3 — Provision Merchant Account

```
POST /identities/{identity_id}/merchants
```

```json
{
  "processor": "DUMMY_V1"
}
```

> Use `DUMMY_V1` for sandbox testing. Replace with real processor name in production.

Key response field: `id` (Merchant ID), `onboarding_state`.

### Onboarding States

| State | Meaning |
|---|---|
| `PROVISIONING` | Application submitted; under review. |
| `APPROVED` | Merchant can process payments and receive payouts. |
| `REJECTED` | Application denied. A new Identity and application are required. |
| `UPDATE_REQUESTED` | Additional information required. |

Listen for the `merchant.approval_status_updated` webhook event to detect state transitions asynchronously.

---

## 4. Buyer / Player Identity & Card Tokenization

### Create Buyer Identity

```
POST /identities
```

```json
{
  "entity": {
    "first_name": "Alex",
    "last_name": "Smith",
    "email": "alex@example.com",
    "phone": "5556667777",
    "type": "BUYER"
  },
  "tags": {
    "feud_user_id": "456"
  }
}
```

Key response field: `id` → store as `provider_consumer_id` on the player/user record.

### Tokenize a Payment Card

```
POST /payment_instruments
```

```json
{
  "identity": "<buyer_identity_id>",
  "number": "4111111111111111",
  "security_code": "123",
  "expiration_month": 12,
  "expiration_year": 2029,
  "type": "PAYMENT_CARD",
  "name": "Alex Smith",
  "address": {
    "line1": "900 Metro Center Blv",
    "city": "Foster City",
    "region": "CA",
    "postal_code": "94404",
    "country": "USA"
  }
}
```

> **PCI Note:** Raw card data should only be sent server-to-server in a PCI-compliant environment. For frontend card capture, use Finix.js or Finix payment links (see Section 5).

Key response field: `id` → store as the payment instrument ID for future DEBIT transfers.

---

## 5. Accepting Payments (Charges)

Corresponds to tracker steps **P3-xx** and **P4-01**.

### Create a Charge (DEBIT Transfer)

```
POST /transfers
```

```json
{
  "merchant": "<merchant_id>",
  "currency": "USD",
  "amount": 10000,
  "payment_instrument": {
    "id": "<payment_instrument_id>"
  },
  "idempotency_id": "<unique-uuid-per-attempt>",
  "tags": {
    "feud_id": "789",
    "player_user_id": "456"
  }
}
```

> **Idempotency:** Always include `idempotency_id` — a unique string (e.g., UUIDv4) generated once per purchase attempt and stored before the API call. If the call fails and is retried with the **same** `idempotency_id`, Finix returns the original response instead of creating a duplicate Transfer. Never reuse an `idempotency_id` across different purchase attempts.

Key response fields:

| Field | Meaning |
|---|---|
| `id` | Transfer ID — store for refund/dispute lookups |
| `state` | `PENDING` → `SUCCEEDED` or `FAILED` |
| `type` | `DEBIT` |
| `amount` | Amount in cents |

### Transfer States

| State | Meaning |
|---|---|
| `PENDING` | Transfer is processing. |
| `SUCCEEDED` | Transfer completed successfully. |
| `FAILED` | Transfer rejected or failed. |
| `CANCELLED` | Transfer was cancelled before completion. |

### Payment Links (Low-Code Option — P4-01)

Finix offers hosted payment links for accepting payments without handling raw card data.
These generate a shareable URL that opens a Finix-hosted checkout page.

- Configured in the Finix Dashboard or via API (see `https://docs.finix.com/low-code-no-code/payment-links`)
- Suitable for Feud's `FeudCheckoutModal` if a redirect-based flow is acceptable
- Payment completion triggers webhook events identical to standard Transfer events

---

## 6. Refunds & Cancellation Paybacks

Corresponds to tracker step **P5-02**.

### Issue a Refund / Reversal

```
POST /transfers/{transfer_id}/reversals
```

```json
{
  "refund_amount": 10000
}
```

| Field | Notes |
|---|---|
| `refund_amount` | Amount in cents. Omit for full refund. Include for partial refunds. |

Key response fields:

| Field | Value |
|---|---|
| `type` | `REVERSAL` |
| `state` | `PENDING` → `SUCCEEDED` |

### Important Constraints

- **Processing time:** 5–10 business days for cardholder to see the credit.
- **Fees:** Transaction fees are **not** refunded when issuing a reversal.
- **Disputed transfers:** Attempted refunds on a disputed transfer return HTTP `409` with error code `CONFLICT`: `"Reversals and refunds on transactions with disputes are not allowed."` — do not attempt refunds if a dispute exists; let the dispute process resolve it.
- **Partial refunds:** Supported. Specify `refund_amount` less than the original transfer amount.

### Feud Cancellation Flow

When a feud is cancelled, issue a REVERSAL for each player's DEBIT Transfer:

```
foreach player_payment in feud_payments:
  POST /transfers/{player_payment.provider_transfer_id}/reversals
  body: { "refund_amount": player_payment.amount }
```

---

## 7. Seller Payouts (Bank Payouts)

Corresponds to tracker step **P5-01**.

### Overview

> **Feud business model clarification:** The **seller/host** of the Feud (the person who listed the item and collected entry fees) receives the 90% cash payout. The **winner** of the Feud receives the physical item listed — not a cash payment. The payout flow described here is entirely between Feud and the seller.

Feud releases 90% of total collected entry fees to the **seller/host** after the winner confirms receipt of the item. The remaining 10% is retained by the platform. This uses a **CREDIT Transfer** targeting the seller's bank account Payment Instrument via their Merchant account (already provisioned during seller onboarding — see Section 3).

> **No separate recipient provisioning needed.** The seller's Identity, bank account Payment Instrument, and Merchant are all set up during the payout setup flow (Section 3). Reuse the seller's existing `provider_consumer_id`, `provider_payout_destination_id`, and `provider_merchant_id` stored on the user record.

### Step 1 — Send the Payout (CREDIT Transfer)

```
POST /transfers
```

```json
{
  "merchant_identity": "<seller_identity_id>",
  "currency": "USD",
  "amount": 9000,
  "destination": "<seller_payment_instrument_id>",
  "processor": "PUSH_TO_ACH",
  "tags": {
    "feud_id": "789",
    "payout_type": "seller_90_percent"
  }
}
```

| `processor` value | Payout Speed |
|---|---|
| `PUSH_TO_ACH` | **Next Day ACH** — Submitted before 12:00 PM PT processed that day; after noon → next business day. |
| `PUSH_TO_SAME_DAY_ACH` | **Same Day ACH** — Submitted before 12:00 PM PT Mon–Fri (excluding federal holidays). |

Key response fields:

| Field | Meaning |
|---|---|
| `id` | Payout Transfer ID |
| `state` | `PENDING` → `SUCCEEDED` or `FAILED` |
| `type` | `CREDIT` |

Store the Transfer `id` as `provider_transfer_id` and map `state` to `provider_payout_status`.

### Feud Payout Calculation

```
total_pot      = sum of all player entry fees
platform_fee   = total_pot * 0.10   ← retained in Application Settlement; no API call
seller_payout  = total_pot * 0.90   ← CREDIT Transfer amount sent to the seller/host
```

> The feud **winner** receives the physical item listed on the feud — this is handled outside of Finix (shipping/delivery). The seller payout is compensation to the host for the item and for running the feud.

Platform retains 100% when dispute review confirms scam or non-delivery (do not issue CREDIT Transfer in that case).

### How the 10% Platform Fee Works in Finix

**Feud's 10% fee is a business-side calculation, not a Finix-level fee field.**

The flow:
1. Each player's entry is charged in full via a DEBIT Transfer (`amount = entry_fee`).
2. All DEBIT funds flow into the Feud platform's **Application Settlement** in Finix.
3. When the Feud ends, a CREDIT Transfer is issued to the winner for exactly `total_pot * 0.90`.
4. The remaining `total_pot * 0.10` stays in the platform's Settlement — no additional API call is needed.

> **Important distinction:** The `fee` field that appears on Finix Transfer objects is the *Finix processing fee* (interchange / platform markup) charged by Finix to the platform — it is **not** the Feud business fee. Do not confuse them. Finix processing fees are configured via Fee Profiles in the Finix Dashboard and deducted automatically.

**Feud payout example:**
```
entry_fee      = 1000 cents ($10.00)
players        = 5
total_pot      = 5000 cents ($50.00)
seller_payout  = 4500 cents ($45.00)   ← CREDIT Transfer amount sent to the seller/host
platform_fee   =  500 cents  ($5.00)   ← retained in Application Settlement; no API call
// The feud winner receives the physical item — no Finix transfer involved
```

---

## 8. Disputes (Chargebacks)

Corresponds to tracker step **P5-04**.

### Overview

A dispute (chargeback) is initiated by a buyer with their card issuer. Finix automatically:
1. Reverses the payment on the cardholder's statement.
2. Debits the Merchant's next Settlement for the full dispute amount.
3. Creates a `Dispute` resource and sends a webhook.

Feud must notify the seller immediately upon receiving a `dispute.created` webhook.

### Dispute Resource

```json
{
  "id": "DIs7yQRkHDdMYhurzYz72SFk",
  "amount": 888888,
  "state": "PENDING",
  "response_state": "NEEDS_RESPONSE",
  "transfer": "TRoTrJ3kqNTFh1P2FJ7A36Ky",
  "reason": "FRAUD",
  "respond_by": "2022-02-03T07:43:03.73Z",
  "identity": "IDpYDM7J9n57q849o9E9yNrG",
  "occurred_at": "2022-01-27T07:42:48.56Z"
}
```

### Dispute States

| State | Meaning |
|---|---|
| `INQUIRY` | Under review by issuing bank. No changes can be made. |
| `PENDING` | Awaiting merchant response or bank decision. |
| `WON` | Dispute decided in merchant's favor. Funds returned. Final. |
| `LOST` | Dispute decided in buyer's favor. Merchant keeps debit. Final. |

### Dispute Response States

| Response State | Meaning |
|---|---|
| `NEEDS_RESPONSE` | Merchant must respond by `respond_by` date. |
| `RESPONDED` | Evidence submitted; issuing bank reviewing. No action needed. |
| `ACCEPTED` | Merchant accepted the dispute (conceded). |
| `NO_RESPONSE_ALLOWED` | Final state — dispute is WON or LOST. |
| `UNKNOWN` | Only occurs in sandbox testing (DUMMY_V1 processor). |

### Dispute Reasons

| Reason | Description |
|---|---|
| `FRAUD` | Cardholder claims they didn't authorize the transaction. Most common. |
| `QUALITY` | Goods/services not as described, damaged, or not delivered. |
| `CLERICAL` | Processing error or cardholder refuses goods. |
| `INQUIRY` | Merchant missed `respond_by` or flagged by card network. |
| `TECHNICAL` | Technical error caused incorrect charge. |

### Managing Disputes via API

**Fetch a dispute:**
```
GET /disputes/{dispute_id}
```

**Submit evidence:**
```
POST /disputes/{dispute_id}/evidence
```
Upload files proving the charge is legitimate (delivery confirmation, signed receipts, communication logs, etc.).

**Accept a dispute (concede):**
```
POST /disputes/{dispute_id}/accept
```

> Once a dispute is in `WON` or `LOST` state, no further actions can be taken.

### Feud Dispute Decision Logic

| Dispute Outcome | Feud Action |
|---|---|
| `WON` (merchant wins) | Proceed with winner payout (if not already done). |
| `LOST` (buyer wins) | Funds already returned to buyer by card network. Do not issue separate refund. |
| Admin confirms scam/non-delivery | Platform retains 100%. Do not issue CREDIT Transfer. |

> **Critical:** Disputed transfers cannot be refunded. Attempting a `POST /transfers/{id}/reversals` on a disputed transfer returns HTTP `409`.

---

## 9. Webhooks

Corresponds to tracker step **P4-02**.

### Create a Webhook Endpoint

```
POST /webhooks
```

```json
{
  "url": "https://your-app.com/webhooks/finix",
  "enabled_events": [
    "transfer.created",
    "transfer.updated",
    "dispute.created",
    "dispute.updated",
    "merchant.created",
    "merchant.updated",
    "merchant.approval_status_updated"
  ],
  "authentication_type": "BASIC",
  "username": "webhook_user",
  "password": "webhook_password"
}
```

| Field | Notes |
|---|---|
| `url` | Your HTTPS webhook endpoint. Must be publicly reachable. |
| `enabled_events` | Filter which events to receive. Omit for all events. |
| `authentication_type` | `BASIC` (recommended) or `BEARER`. Finix will include these credentials in the webhook POST request. |

Key response field: `id` (Webhook ID), `secret_signing_key` (used for HMAC verification).

### Update / Disable a Webhook

```
PUT /webhooks/{webhook_id}
```

```json
{
  "enabled": false
}
```

### Webhook Signature Verification

Finix signs every webhook payload using **HMAC-SHA256** with the `secret_signing_key`.

The signature is sent in the `Finix-Signature` HTTP header alongside the POST request.

**Verification logic:**
1. Extract the raw request body (as bytes — do not parse JSON first).
2. Compute `HMAC-SHA256(key=secret_signing_key, message=raw_body)`.
3. Compare the computed digest to the value in the `Finix-Signature` header.
4. Reject the request if the signatures do not match.

> Always verify the signature before processing any webhook payload to prevent injection attacks.

### Webhook Retry Schedule

If your endpoint returns a non-`2xx` status, Finix retries up to **10 times**:

| Attempt | Delay After Previous |
|---|---|
| 1 | Immediate |
| 2 | ~5 minutes |
| 3–10 | Increasing exponential backoff |

Respond with `HTTP 200` immediately upon receipt; process asynchronously to avoid timeouts.

### Webhook Payload Structure

All webhook events share this envelope:

```json
{
  "type": "created",
  "entity": "transfer",
  "occurred_at": "2022-01-27T07:43:03.48Z",
  "_embedded": {
    "transfers": [ { ... } ]
  }
}
```

The `entity` key matches the resource type (`transfer`, `dispute`, `merchant`, `settlement`, etc.).
The `type` key is `created` or `updated`.

### Webhook Deduplication

Finix may deliver the same event more than once (network retries, infrastructure issues). To prevent double-processing:

1. Extract the event's unique identifier from the embedded resource (e.g., `Transfer.id`, `Dispute.id`).
2. Before processing, check whether this ID has already been handled.
3. If already processed, return `HTTP 200` immediately and skip all business logic.
4. Otherwise, mark the ID as processed **before** executing side effects (payout release, refund trigger, etc.).

#### Xano Implementation — `webhook_event` Table

The `webhook_event` table exists at `tables/33_webhook_event.xs` with the following schema:

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Auto-increment primary key |
| `event_id` | text | The resource ID from the payload (e.g., `Transfer.id`, `Dispute.id`). **Unique index — duplicate inserts fail.** |
| `event_type` | text | e.g., `transfer.updated`, `dispute.created` |
| `entity_type` | text | e.g., `transfer`, `dispute`, `merchant` |
| `raw_payload` | json | Full payload (for audit/replay) |
| `created_at` | timestamp | Set to `now()` on insert |

In the `apis/payment/277_provider_webhook_POST.xs` handler:

```
// 1. Verify HMAC-SHA256 signature (reject if invalid)
// 2. Extract event_id from embedded resource
event_id = payload._embedded.transfers[0].id  // or disputes[0].id etc.

// 3. Attempt insert — unique index on event_id prevents duplicates
try {
  db.query(webhook_event).create({
    event_id:    event_id,
    event_type:  payload.type,
    entity_type: payload.entity,
    raw_payload: payload
  })
} catch (e) {
  // Unique constraint violation = already processed → return 200 immediately
  return {"received": true}
}

// 4. Insert succeeded → proceed with business logic (payout release, refund, etc.)
```

> Wrap the insert in a `try_catch`. If the `catch` block fires due to a unique constraint violation, simply return `{"received": true}` with HTTP 200. Do not re-throw.

---

## 10. Webhook Events Reference

### Transfer Events

| Event | Trigger |
|---|---|
| `transfer.created` | New DEBIT, REVERSAL, or CREDIT Transfer created |
| `transfer.updated` | Transfer state changed (e.g., PENDING → SUCCEEDED) |

Sample payload (`transfer.updated`, state → SUCCEEDED):
```json
{
  "type": "updated",
  "entity": "transfer",
  "_embedded": {
    "transfers": [{
      "id": "TRjgpj7b7xZXN18XTCtywDah",
      "amount": 10000,
      "state": "SUCCEEDED",
      "type": "DEBIT",
      "currency": "USD"
    }]
  }
}
```

### Dispute Events

| Event | Trigger |
|---|---|
| `dispute.created` | New chargeback filed |
| `dispute.updated` | Dispute state or response_state changed |

Sample payload (`dispute.created`):
```json
{
  "type": "created",
  "entity": "dispute",
  "_embedded": {
    "disputes": [{
      "id": "DIs7yQRkHDdMYhurzYz72SFk",
      "amount": 888888,
      "state": "PENDING",
      "reason": "FRAUD",
      "transfer": "TRoTrJ3kqNTFh1P2FJ7A36Ky",
      "respond_by": "2022-02-03T07:43:03.73Z"
    }]
  }
}
```

### Merchant Events

| Event | Trigger |
|---|---|
| `merchant.created` | Merchant provisioning request submitted |
| `merchant.updated` | Merchant fields updated |
| `merchant.approval_status_updated` | `onboarding_state` changed |

Key `onboarding_state` values: `PROVISIONING`, `APPROVED`, `REJECTED`, `UPDATE_REQUESTED`.

### Settlement Events

| Event | Trigger |
|---|---|
| `settlement.accruing` | Settlement started accruing Transfers |
| `settlement.created` | Settlement finalized and awaiting approval |
| `settlement.approved` | Settlement approved; funds disbursed to Merchant |

### Refund (REVERSAL) Event

Refunds fire as `transfer.created` events with `type: REVERSAL` in the embedded Transfer object.

---

## 11. Error Handling

### Transfer Failure (Card Declined)

When a DEBIT or CREDIT Transfer fails, the Transfer `state` is set to `FAILED` and two fields are populated:

| Field | Description |
|---|---|
| `failure_code` | Machine-readable reason string |
| `failure_message` | Human-readable explanation |

Common `failure_code` values for card declines:

| `failure_code` | Meaning | Recommended Action |
|---|---|---|
| `GENERIC_DECLINE` | Card declined, no specific reason | Ask player to use a different card |
| `INSUFFICIENT_FUNDS` | Card has no funds | Ask player to use a different card |
| `INVALID_CARD_NUMBER_OR_EXPIRED_CARD` | Bad card number or expired | Ask player to re-enter card details |
| `INVALID_CVV` | Wrong security code | Ask player to re-enter CVV |
| `FRAUD_DETECTED_BY_ISSUER` | Issuer blocked as suspected fraud | Ask player to contact their bank |
| `FRAUD_DETECTED_BY_FINIX` | Finix risk engine blocked the charge | Do not retry; contact Finix Support |
| `LOST_OR_STOLEN_CARD` | Card reported lost/stolen | Do not retry; reject the payment |
| `DO_NOT_HONOR` | General issuer refusal | Ask player to use a different card |
| `EXCEEDS_APPROVAL_LIMIT` | Amount too high for this card | Inform player; do not retry |

For payout failures (`CREDIT` Transfer type), the same `failure_code` / `failure_message` fields apply. Additionally check `INVALID_BANK_ACCOUNT_NUMBER` and `BANK_ACCOUNT_CLOSED` for ACH payout failures.

### API Error Response Format

For request-level errors (bad input, conflicts, auth failures), Finix returns an `errors` array:

```json
{
  "total": 1,
  "_embedded": {
    "errors": [
      {
        "logref": "180636a5364866d0",
        "message": "Human-readable description of the error",
        "code": "ERROR_CODE",
        "_links": {
          "self": { "href": "https://finix.sandbox-payments-api.com/transfers" }
        }
      }
    ]
  }
}
```

HTTP status codes to handle:

| HTTP Status | Meaning | Action |
|---|---|---|
| `200` / `201` | Success | Process normally |
| `400` | Bad request / validation error | Fix request payload; log `errors[].message` |
| `401` | Authentication failed | Check API key credentials |
| `404` | Resource not found | Verify the ID used in the URL |
| `409` | Conflict (e.g., refund on disputed transfer) | Do not retry; handle per business logic |
| `422` | Unprocessable entity (semantic validation) | Fix request payload fields |
| `429` | Rate limit exceeded | Implement exponential backoff; retry after delay |
| `5xx` | Finix server error | Retry with exponential backoff; alert if persistent |

### Rate Limits

| Environment | Reads | Writes |
|---|---|---|
| Production | 100 / sec | 100 / sec |
| Sandbox | Not publicly documented | Not publicly documented |

On `429`: use exponential backoff. Begin retrying after 1 second, doubling each attempt. Do not retry indefinitely — cap at 5 attempts then surface an error to the user.

---

## 12. Feud Tracker → Finix API Mapping

| Tracker Step | Description | Finix API |
|---|---|---|
| P1-01 | Create seller profile | `POST /identities` (type: SELLER) |
| P1-02 | Save seller bank account | `POST /payment_instruments` (BANK_ACCOUNT) |
| P1-03 | Provision seller merchant | `POST /identities/{id}/merchants` |
| P1-04 | Monitor seller KYC approval | Webhook: `merchant.approval_status_updated` |
| P2-01 | Register player/buyer | `POST /identities` (type: BUYER) |
| P2-02 | Tokenize player card | `POST /payment_instruments` (PAYMENT_CARD) |
| P3-01 | Charge player entry fee | `POST /transfers` (DEBIT) with `idempotency_id` |
| P4-01 | Hosted checkout flow | Finix Payment Links (low-code) or Finix.js |
| P4-02 | Register webhook endpoint | `POST /webhooks` |
| P5-01 | Release 90% to seller/host | `POST /transfers` (CREDIT, PUSH_TO_ACH); amount = `total_pot * 0.90`; winner receives the item, not cash |
| P5-02 | Refund players on cancellation | `POST /transfers/{id}/reversals` |
| P5-03 | Platform retains 10% fee | No API call — retained in Application Settlement automatically |
| P5-04 | Handle disputes/chargebacks | Webhook: `dispute.created`/`dispute.updated`; `GET /disputes/{id}` |

---

## 13. Schema Field Mapping

Feud uses provider-agnostic field names. This table maps those to the corresponding Finix resource fields.

| Feud Schema Field | Finix Resource Field | Resource |
|---|---|---|
| `provider_consumer_id` | `Identity.id` | Identity (seller, buyer, or recipient) |
| `provider_payout_destination_id` | `Payment_Instrument.id` | Bank account Payment Instrument |
| `provider_merchant_id` | `Merchant.id` | Merchant (seller or recipient) |
| `provider_transfer_id` | `Transfer.id` | DEBIT or CREDIT Transfer |
| `provider_payout_status` | `Transfer.state` | `PENDING` / `SUCCEEDED` / `FAILED` |
| `provider_dispute_id` | `Dispute.id` | Dispute |
| `provider_webhook_id` | `Webhook.id` | Webhook subscription |
| `provider_signing_key` | `Webhook.secret_signing_key` | Stored securely for HMAC signature verification |

### Environment Variables

```
PAYMENT_PROVIDER_API_KEY         # Base64(username:password) or raw username:password
PAYMENT_PROVIDER_API_BASE_URL    # https://finix.sandbox-payments-api.com  OR  https://finix.payments-api.com
PAYMENT_PROVIDER_SITE_ID         # Finix Application ID
```

---

*Last updated: based on Finix API version `2022-02-01`. Verify against [https://docs.finix.com](https://docs.finix.com) when the API version changes.*
