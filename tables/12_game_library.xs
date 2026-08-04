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
    video? preview_video?

    int levels_count?
    int avg_duration_minutes?

    // Anti-bot floor: fastest plausible human completion time in milliseconds.
    // Submissions below this value are rejected. Null/0 falls back to a global default.
    int min_time_ms?

    // ---- Boost ----
    // Game-level master switch. The individual boosts a game offers, with
    // their own copy, duration and pricing, live in the boost_type table.
    // Turning this off hides and disables all of them at once.
    bool boost_enabled?=false

    // Deprecated: superseded by boost_type.description, which is per boost.
    // Kept so no existing copy is destroyed; nothing reads it.
    text boost_description? filters=trim

    // Deprecated: superseded by boost_type.duration_ms, which is per boost.
    // Kept so no existing value is destroyed; nothing reads it.
    int boost_duration_ms?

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
