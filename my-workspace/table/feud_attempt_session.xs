table feud_attempt_session {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int feud_id {
      table = "feud"
    }
  
    int feud_player_id {
      table = "feud_player"
    }
  
    // One-time, server-issued nonce that binds a single game attempt to a
    // server-recorded start time. Required when submitting a score.
    text nonce filters=trim
  
    // Server timestamp captured when the game session was started.
    timestamp started_at?=now
  
    // Flipped to true once the nonce is consumed by a submission (prevents replay).
    bool used?=false
  
    // Anti-bot audit signals captured at session start.
    text client_ip?
    text user_agent?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree|unique", field: [{name: "nonce", op: "asc"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]
  guid = "Nb10KKx9r-jhcQDJ52VptQi12Y4"
}
