//  Ledger of every change to a boost_balance_account, in order.
// 
//  (account_id, seq) unique: the race lock described on the account table.
//  idem_key unique: the same event can never be applied twice, e.g.
//  "topup:<id>", "spend:<activation_id>", "ref_first:<player_referral id>",
//  "milestone:<player_referral_milestone id>", "refund:<topup id>".
table boost_balance_txn {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int account_id {
      table = "boost_balance_account"
    }
  
    int seq filters=min:1
    text idem_key filters=trim|min:1
    enum kind {
      values = [
        "topup"
        "spend"
        "referral_credit"
        "milestone_credit"
        "refund"
        "chargeback"
        "admin_adjust"
        "free_grant"
      ]
    }
  
    // Signed changes, in cents, and the balances right after.
    int paid_delta?
  
    int credit_delta?
    int paid_after filters=min:0
    int credit_after filters=min:0
  
    // Context, when there is one.
    int feud_id?
  
    int feud_player_id?
    text boost_key?
    int activation_id?
    int topup_id?
    text note?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {
      type : "btree|unique"
      field: [{name: "account_id", op: "asc"}, {name: "seq", op: "asc"}]
    }
    {
      type : "btree|unique"
      field: [{name: "idem_key", op: "asc"}]
    }
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  guid = "FWHIuphGla114519sLA6pakfjsg"
}