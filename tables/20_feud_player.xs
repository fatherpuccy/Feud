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
    password password? filters=min:8|minAlpha:1|minDigit:1
  
    // Legacy SHA-256 password storage kept only for migration of older rows.
    text password_hash?
  
    text referral_code?
    text referrer_code_used?
    int score_time_ms? filters=min:0
    enum status {
      values = ["registered", "attempted", "retried", "disqualified", "winner"]
    }
  
    // Attempts granted by successful payments or referral bonuses
    int attempts_available? filters=min:0

    // Session token issued on login/registration to authenticate attempt submissions
    text session_token? filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [{name: "feud_id", op: "asc"}, {name: "email", op: "asc"}]
    }
    {
      type : "btree|unique"
      field: [{name: "feud_id", op: "asc"}, {name: "username", op: "asc"}]
    }
  ]
}