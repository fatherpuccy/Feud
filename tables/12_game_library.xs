table game_library {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    text title filters=trim
    text description? filters=trim
    text thumbnail_url? filters=trim
    text play_url filters=trim
    enum status {
      values = ["active", "inactive"]
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
    {type: "btree|unique", field: [{name: "title", op: "asc"}]}
  ]
}