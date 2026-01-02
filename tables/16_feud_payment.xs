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
  
    int user_id {
      table = "user"
    }
  
    decimal amount_usd?=6 filters=min:0
    enum status {
      values = ["authorized", "held", "released", "refunded", "failed"]
    }
  
    text provider?="stripe_connect" filters=trim
    text provider_ref? filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "entry_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
  ]
}