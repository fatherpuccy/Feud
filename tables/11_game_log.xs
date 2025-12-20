// Stores detailed records of game lifecycle events for auditing, debugging, and monitoring automated processes.
table game_log {
  auth = false

  schema {
    int id
    timestamp created_at?=now
  
    // Type of game lifecycle event (e.g., 'game_closed', 'winner_selection_attempt').
    text event_type? filters=trim
  
    // References the game associated with this log entry.
    int game_id? {
      table = "game"
    }
  
    // Status of the event (e.g., 'success', 'failed', 'pending').
    text status? filters=trim
  
    // Stores relevant data, such as error messages or API responses, in JSON format.
    json data_payload?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "gin", field: [{name: "xdo", op: "jsonb_path_op"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]
}