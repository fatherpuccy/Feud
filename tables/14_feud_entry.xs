table feud_entry {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    int user_id {
      table = "user"
    }
  
    int payment_id? {
      table = "feud_payment"
    }
  
    enum status {
      values = ["pending_payment", "paid", "refunded", "cancelled"]
    }
  
    int best_time_ms?
    int best_attempt_id? {
      table = "feud_attempt"
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "user_id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [{name: "feud_id", op: "asc"}, {name: "user_id", op: "asc"}]
    }
  ]
}