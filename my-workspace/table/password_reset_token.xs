table password_reset_token {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int user_id {
      table = "user"
    }
  
    text token_hash filters=trim
    timestamp expires_at
    timestamp used_at?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "user_id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [{name: "token_hash", op: "asc"}]
    }
    {type: "btree", field: [{name: "expires_at", op: "asc"}]}
  ]

  guid = "YQGyiBAd0ccPEXSpVEcoofQFj0o"
}