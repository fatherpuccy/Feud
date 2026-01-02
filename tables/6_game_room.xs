// Game room information
// Deprecated: replaced by feud_entry and feud_attempt for the marketplace pivot.
table game_room {
  auth = false

  schema {
    int id
    timestamp created_at?=now
  
    // game_id
    int game_id {
      table = "game"
    }
  
    // user_id
    int user_id {
      table = "user"
    }
  
    // joined at
    date? joined_at
  
    // Example: “active”, “finished”
    text status filters=trim
  
    // Useful for displaying leaderboard positions later
    int rank
  
    // is the user a winner or not
    bool is_winner
  
    // "Stores how long the player took to complete the game."
    int completion_time?
  
    // "Tracks the number of attempts by the user for this game."
    int attempt_number?=1
  
    // Marks whether this is a retry attempt.
    bool is_retry?
  
    // "Marks if the retry was granted via referral bonus."
    bool bonus_used?
  
    // Marks whether this player has been granted a retry opportunity.
    bool retry_granted?
  
    // Tracks how many retries a user has consumed for a specific game. This column will have a default value of 0.
    int retries_used?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  tags = ["game_room"]
}