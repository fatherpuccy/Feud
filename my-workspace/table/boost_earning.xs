//  One recipient's share of one paid boost sale. A sale produces a host row,
//  plus a referrer row when it falls on a referred host's first revenue feud.
//  Shares are of the NET amount (after Stripe's fee), in the currency Stripe
//  settled the sale into (the balance transaction's currency).
// 
//  status transitions:
//    held      -> available  (7 days after the sale)
//    available -> paid       (included in a weekly transfer)
//    held/available -> reversed  (sale refunded before it was paid out)
//    paid      -> clawed_back    (sale refunded after payout; subtracted from the next payout)
table boost_earning {
  auth = false

  schema {
    int id
    timestamp created_at?=now
  
    // Which purchase table the sale lives in
    enum purchase_kind {
      values = ["pack", "combo", "pass", "use", "topup"]
    }
  
    int purchase_id
    int feud_id {
      table = "feud"
    }
  
    int recipient_user_id {
      table = "user"
    }
  
    enum role {
      values = ["host", "referrer"]
    }
  
    // Stripe charge the money came from
    text charge_id filters=trim
  
    // Balance transaction figures for the whole sale, in minor units
    int gross_cents
  
    int fee_cents
    int net_cents
    text currency filters=trim|lower
  
    // This recipient's share of net_cents
    int amount_cents
  
    // When the 7-day hold ends
    timestamp available_at
  
    enum status {
      values = ["held", "available", "paid", "reversed", "clawed_back"]
    }
  
    // The weekly transfer that paid this row out
    int payout_id? {
      table = "host_payout"
    }
  
    // The weekly transfer that recovered this row after a refund
    int clawback_payout_id? {
      table = "host_payout"
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {
      type : "btree|unique"
      field: [
        {name: "purchase_kind", op: "asc"}
        {name: "purchase_id", op: "asc"}
        {name: "role", op: "asc"}
      ]
    }
    {
      type : "btree"
      field: [
        {name: "recipient_user_id", op: "asc"}
        {name: "status", op: "asc"}
      ]
    }
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
  ]

  guid = "u4go0pI90PBsvVI9E98qQxsmlDQ"
}