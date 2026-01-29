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
  
    // NOTE: password_hash removed — player passwords are not stored here.
    text referral_code?
  
    text referrer_code_used?
    int retries_available? filters=min:0
    int score_time_ms? filters=min:0
    enum status {
      values = ["registered", "attempted", "retried", "disqualified", "winner"]
    }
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