table feud_dispute {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    int winner_feud_player_id {
      table = "feud_player"
    }
  
    text description filters=trim
    enum dispute_nature? {
      values = [
        "not_arrived_after_eta"
        "arrived_damaged"
        "arrived_different_from_pictures"
        "other"
      ]
    }
  
    // Winner-provided photo evidence of damage or wrong item
    image item_picture?
  
    enum status {
      values = ["open", "under_review", "resolved_refund", "resolved_release"]
    }
  
    text resolution_notes? filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {
      type : "btree"
      field: [{name: "winner_feud_player_id", op: "asc"}]
    }
    {type: "btree", field: [{name: "status", op: "asc"}]}
  ]
}
