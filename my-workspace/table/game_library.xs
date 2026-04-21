table game_library {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    text title filters=trim
    text slug? filters=trim
    text description? filters=trim
    text instruction? filters=trim
  
    // A video preview of the game.
    video preview_video?
  
    int levels_count?
    int avg_duration_minutes?
    text play_url filters=trim
    enum status {
      values = ["active", "inactive"]
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "status", op: "asc"}]}
    {type: "btree|unique", field: [{name: "title", op: "asc"}]}
    {type: "btree|unique", field: [{name: "slug", op: "asc"}]}
  ]

  guid = "XMkKpMp0wUhBrjl9SDWjVdN0DrA"
}