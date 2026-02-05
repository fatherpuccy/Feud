table feud_player {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    text full_name?
    text email?
    text address?
    text phone?
    text username?
  
    // Passwords are stored as a secure SHA-256 hash when collected
    text password_hash?
  
    text referral_code?
    text referrer_code_used?
    int score_time_ms? filters=min:0
    enum status {
      values = ["registered", "attempted", "retried", "disqualified", "winner"]
    }
  
    // Attempts granted by successful payments or referral bonuses
    int attempts_available? filters=min:0
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [{name: "feud_id", op: "asc"}, {name: "id", op: "asc"}]
    }
  ]
}