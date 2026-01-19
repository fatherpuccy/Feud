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
  
    // Client-provided session identifier (for deduping visits)
    text session_id?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "user_id", op: "asc"}]}
    {type: "btree", field: [{name: "session_id", op: "asc"}]}
    {
      type : "btree|unique"
      field: [
        {name: "feud_id", op: "asc"}
        {name: "session_id", op: "asc"}
      ]
    }
  ]
}