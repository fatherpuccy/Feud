table feud_player_password_reset_token {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_player_id {
      table = "feud_player"
    }
  
    int feud_id {
      table = "feud"
    }
  
    text token_hash filters=trim
    timestamp expires_at
    timestamp used_at?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [{name: "token_hash", op: "asc"}]
    }
    {type: "btree", field: [{name: "expires_at", op: "asc"}]}
  ]

  guid = "35r-Uar-mTpF3C9ts0NElQa9IVQ"
}