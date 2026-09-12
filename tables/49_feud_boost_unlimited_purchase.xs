// An Unlimited Boost Pass purchase attempt, and — once paid — the entitlement
// window itself. One row per Stripe Checkout Session for a pass.
//
// status transitions mirror feud_boost_purchase:
//   pending -> paid      (only after Stripe itself reports payment_status=paid)
//   pending -> expired   (session abandoned)
//   paid    -> refunded  (support action)
//
// "expired" above is the CHECKOUT SESSION expiring, not the pass. A pass that
// has simply run out of hours stays status="paid" with expires_at in the past
// — it was paid for and it was delivered. Only the timestamps decide whether
// it is currently live, which is what makes a lapsed pass indistinguishable
// from never having bought one at exactly the right moment.
//
// The entitlement lives on this row rather than in a separate grants table
// because a pass has no lifecycle of its own: it is created by a payment, it
// is never partially consumed, and it ends by clock alone. Splitting it out
// would add a table whose rows map one-to-one onto these forever.
//
// provider_session_id is UNIQUE for the same reason as the other two purchase
// tables: the webhook and the browser-side confirm call can both fire for the
// same session, and only the first one to latch credited_at opens the window.
table feud_boost_unlimited_purchase {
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

    int pass_id {
      table = "boost_unlimited_pass"
    }

    // Snapshot of boost_unlimited_pass.duration_hours at purchase time, so
    // re-pricing or re-timing the catalogue row never retroactively shortens
    // or extends a window somebody already paid for.
    int duration_hours filters=min:1

    // Price snapshot at purchase time, in minor units (cents)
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

    // The live window. Both are null until the purchase settles.
    //
    // starts_at is when the pass was paid for; expires_at is what every
    // entitlement check actually reads. Buying a second pass while one is
    // still live stacks: the new expires_at is measured from the old one
    // rather than from now, so no paid-for hours are ever thrown away.
    timestamp starts_at?
    timestamp expires_at?

    // Set when the window was actually opened. Guards double-granting.
    timestamp credited_at?
  }

  // The last index is the entitlement lookup on the hot path: "does this
  // player have a live pass right now" runs on every boost activation and
  // every panel load.
  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
    {type: "btree|unique", field: [{name: "provider_session_id", op: "asc"}]}
    {
      type : "btree"
      field: [
        {name: "feud_player_id", op: "asc"}
        {name: "expires_at", op: "desc"}
      ]
    }
  ]
  guid = "sAKmgny5EoJgNhhcOo7oScd6sMA"
}
