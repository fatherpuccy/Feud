// A Boost purchase attempt. One row per Stripe Checkout Session.
//
// status transitions:
//   pending -> paid      (only after Stripe itself reports payment_status=paid)
//   pending -> expired   (session abandoned)
//   paid    -> refunded  (support action)
//
// provider_session_id is UNIQUE, which is what makes crediting idempotent:
// the webhook and the browser-side confirm call can both fire for the same
// session and only the first one to flip status to "paid" credits the wallet.
table feud_boost_purchase {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }

    int feud_player_id {
      table = "feud_player"
    }

    // Which boost was bought. Matches boost_type.boost_key.
    text boost_key filters=trim|min:1

    // Number of boosts bought in this transaction
    int quantity filters=min:1

    // Price snapshot at purchase time, in minor units (cents)
    int unit_amount_cents filters=min:1
    int total_amount_cents filters=min:1
    text currency filters=trim|min:3

    enum status {
      values = ["pending", "paid", "failed", "expired", "refunded"]
    }

    // Generic provider naming so the processor can be swapped later
    text provider filters=trim
    text provider_session_id filters=trim|min:1
    text provider_payment_intent_id?

    timestamp paid_at?

    // Set when the wallet was actually credited. Guards double-crediting.
    timestamp credited_at?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
    {type: "btree|unique", field: [{name: "provider_session_id", op: "asc"}]}
  ]
  guid = "Z6jjyxBScgHoq9VbezBe2IeY-e4"
}
