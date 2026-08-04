table winner {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    // Slug copy for easier lookups without numeric id
    text feud_slug?
  
    int feud_player_id {
      table = "feud_player"
    }
  
    // Raw feud id for stable joins (mirror of feud_id linked field)
    int feud_id_int?
  
    text full_name?
    text email?
    text phone?
    text username?
    int best_time_ms?

    // 1-based leaderboard position of this winner
    int rank?
  
    // Timestamp after which the winner's contact info is purged (feud end + 60 days)
    timestamp purge_at?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_slug", op: "asc"}]}
    {type: "btree", field: [{name: "feud_id_int", op: "asc"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  guid = "a9laDv4u790qOBS50b928dYkhRw"
}