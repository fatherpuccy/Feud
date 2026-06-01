table feud_attempt {
  auth = false

  schema {
    int id
    timestamp submitted_at?=now
    int feud_id {
      table = "feud"
    }
  
    int feud_player_id {
      table = "feud_player"
    }
  
    int entry_id {
      table = "feud_entry"
    }
  
    int time_ms filters=min:1
  
    // Anti-bot audit signals (server-recorded, never client-trusted for scoring)
    text client_ip?
    text user_agent?
  
    // Wall-clock ms between server-issued game-start nonce and this submission.
    // Null for legacy/host submissions that do not use the nonce flow.
    int server_elapsed_ms?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "feud_id", op: "asc"}]}
    {type: "btree", field: [{name: "feud_player_id", op: "asc"}]}
    {type: "btree", field: [{name: "entry_id", op: "asc"}]}
    {type: "btree", field: [{name: "submitted_at", op: "desc"}]}
  ]

  guid = "ft1rephgx1_bKihWbfVxCEt_kLE"
}