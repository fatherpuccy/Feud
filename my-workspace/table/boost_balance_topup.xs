// A Stripe Checkout top-up of a boost_balance_account. Also a FIFO "lot":
// remaining_cents is the part of this payment not spent yet, and spends draw
// from the oldest paid lot first so each boost use knows whose money paid
// for it (and therefore its net after Stripe's fee).
table boost_balance_topup {
  auth = false

  schema {
    int id
    timestamp created_at?=now

    int account_id {
      table = "boost_balance_account"
    }

    // Where the player was when they topped up.
    int feud_id?
    int feud_player_id?

    int amount_cents filters=min:1
    text currency?=usd filters=trim|lower

    enum status {
      values = ["pending", "paid", "failed", "expired", "refunded", "disputed"]
    }

    text provider?=stripe filters=trim
    text provider_session_id filters=trim|min:1
    text provider_payment_intent_id?
    text charge_id?

    // Stripe's card fingerprint, for the self-referral check.
    text card_fingerprint?

    timestamp paid_at?
    timestamp credited_at?

    // Unspent part of this payment, in cents.
    int remaining_cents?=0 filters=min:0

    // From Stripe's balance transaction, filled by the hourly earnings job.
    int gross_cents?
    int fee_cents?
    int net_cents?

    // Currency of gross/fee/net: the Stripe account's settlement currency,
    // which can differ from the USD the player was charged in.
    text settle_currency?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {
      type : "btree|unique"
      field: [{name: "provider_session_id", op: "asc"}]
    }
    {type: "btree", field: [{name: "account_id", op: "asc"}]}
    {type: "btree", field: [{name: "charge_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
  ]
  guid = "rxFBO30hRqUaTx20TyX4aRhBVo8"
}
