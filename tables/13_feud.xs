table feud {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int user_id {
      table = "user"
    }
  
    text title filters=trim
    text description filters=trim
  
    // Item specifics captured at listing time (label/value pairs).
    json item_specifics?
  
    attachment[] item_media?
    int game_id {
      table = "game_library"
    }
  
    timestamp start_time
    timestamp end_time
    decimal entry_fee_usd? filters=min:0
    decimal platform_fee_percent?=6 filters=min:0
    int players_count? filters=min:0
    decimal revenue_usd? filters=min:0
    enum status {
      values = [
        "draft"
        "active"
        "ended"
        "pending_confirmation"
        "completed"
        "cancelled"
        "disputed"
        "refunded"
      ]
    }
  
    int winner_user_id? {
      table = "user"
    }
  
    int winner_time_ms?
  
    // References the specific template chosen from the `feud_template` table for this feud.
    int feud_template_id? {
      table = "feud_template"
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "user_id", op: "asc"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
    {type: "btree", field: [{name: "start_time", op: "asc"}]}
    {type: "btree", field: [{name: "end_time", op: "asc"}]}
  ]
}