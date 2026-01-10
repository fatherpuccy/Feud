table feud_visit {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    int user_id? {
      table = "user"
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "user_id", op: "asc"}]}
  ]
}