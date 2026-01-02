// Stores all payment transactions from Feud, including user, game, amount, and Stripe payment details.
// Deprecated: replaced by feud_payment and feud_payout for the marketplace pivot.
table payments {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int user_id {
      table = "user"
    }
  
    // Which game it’s for
    int game_id {
      table = "game"
    }
  
    // payment amount
    decimal amount?
  
    // usd
    text currency filters=trim
  
    // e.g. “pending”, “succeeded”, “failed”
    text status filters=trim
  
    // The ID Stripe sends back
    text stripe_payment_intent_id filters=trim
  
    // References the specific game pass associated with this payment.
    int game_pass_id?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  tags = ["transactions"]
}