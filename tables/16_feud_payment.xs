table feud_payment {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    int entry_id? {
      table = "feud_entry"
    }
  
    // Player who paid
    int feud_player_id {
      table = "feud_player"
    }
  
    text full_name?
    text email?
    text address?
    text phone?
    text username?
    text referral_code?
    text referrer_code_used?
    enum status {
      values = ["authorized", "held", "released", "refunded", "failed"]
    }
  
    text provider?="stripe_connect" filters=trim
    text provider_ref? filters=trim
    decimal amount? filters=min:0
    text currency?=usd filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "entry_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
  ]
}