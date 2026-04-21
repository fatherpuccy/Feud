table feud_entry {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    // Player who registered and paid for this feud
    int feud_player_id {
      table = "feud_player"
    }
  
    // "paid" means access granted at least once (has ever paid)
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
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [
        {name: "feud_id", op: "asc"}
        {name: "feud_player_id", op: "asc"}
      ]
    }
  ]

  guid = "0bMXK6pjMT9OsQKYpYDir-bGKO8"
}