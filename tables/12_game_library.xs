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
    // Every game gets its own Boost, because the games share no mechanics.
    // Only set boost_enabled once the game's own JS implements the effect and
    // listens for the "feud_boost_activate" message — without that the star
    // button takes the player's money and does nothing.
    bool boost_enabled?=false

    // Player-facing copy describing what THIS game's Boost does, shown on the
    // registration panel. Written per game; the frontend falls back to generic
    // copy when it's empty.
    text boost_description? filters=trim

    // How long this game's effect lasts. Null falls back to the platform
    // default in $env.BOOST_DURATION_MS.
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
