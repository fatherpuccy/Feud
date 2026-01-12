table winner {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int rank?
    decimal prize_amount?
    int user_id? {
      table = "user"
    }
    // Feud this win belongs to
    int feud_id? {
      table = "feud"
    }
    // Best time in milliseconds for this win
    int best_time_ms?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]
}
