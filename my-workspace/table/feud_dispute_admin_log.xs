table feud_dispute_admin_log {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int dispute_id {
      table = "feud_dispute"
    }
  
    int admin_id {
      table = "feud_admin"
    }
  
    enum action {
      values = [
        "mark_under_review"
        "release_payout"
        "refund_players"
        "release_to_platform_and_ban_seller"
        "resolve_platform_fulfillment"
      ]
    }
  
    text note? filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "dispute_id", op: "asc"}]}
    {type: "btree", field: [{name: "admin_id", op: "asc"}]}
    {type: "btree", field: [{name: "action", op: "asc"}]}
  ]

  guid = "KPIfANMv8gV_hAsZd66BhRh2ORE"
}