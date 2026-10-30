//  A Boost Combo purchase attempt. One row per Stripe Checkout Session for a
//  combo (never a single boost — see feud_boost_purchase for that path).
// 
//  status transitions mirror feud_boost_purchase:
//    pending -> paid      (only after Stripe itself reports payment_status=paid)
//    pending -> expired   (session abandoned)
//    paid    -> refunded  (support action)
// 
//  provider_session_id is UNIQUE for the same reason as feud_boost_purchase:
//  the webhook and the browser-side confirm call can both fire for the same
//  session and only the first one to flip status to "paid" credits the
//  wallets.
// 
//  Kept as its own table rather than folded into feud_boost_purchase because a
//  combo purchase has no single boost_key — it credits N of every enabled
//  boost_type row at settle time — so cramming it into the single-boost
//  table's shape would either break that table's unique index semantics or
//  force a nullable boost_key onto rows that always have one today.
table feud_boost_combo_purchase {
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
  
    int combo_id {
      table = "boost_combo"
    }
  
    // Snapshot of boost_combo.bundle_size at purchase time — how many of
    // EACH boost this purchase credits, not a total across all boosts.
    int quantity_per_boost filters=min:1
  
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
  
    // Set when the wallets were actually credited. Guards double-crediting.
    timestamp credited_at?

    // The two boost_keys this combo credits: the player's picks when they
    // bought it. Null on combos bought before picks existed, which credit
    // every enabled boost of the game as they always did.
    json boost_keys?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
    {
      type : "btree|unique"
      field: [{name: "provider_session_id", op: "asc"}]
    }
  ]

  guid = "tCm6ter_nvdzEquSqGI35Q_mgvI"
}