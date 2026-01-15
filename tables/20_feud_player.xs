table feud_player {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    int player_id {
      table = "user"
    }
  
    text full_name?
    text email?
    text address?
    text phone?
    text username?
    text referral_code?
    text referrer_code_used?
    enum status {
      values = ["pending", "active", "disqualified", "removed"]
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "player_id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [{name: "feud_id", op: "asc"}, {name: "player_id", op: "asc"}]
    }
  ]
}