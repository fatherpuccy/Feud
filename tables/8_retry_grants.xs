// This table keeps track of who earned a retry (referrers) and whether or not they’ve used it.
// It ensures retries can be granted automatically even if the referrer hasn’t joined the game yet.
table retry_grants {
  auth = false

  schema {
    int id
    timestamp created_at?=now
  
    // The referrer who earned the retry
    int user_id? {
      table = "user"
    }
  
    // The game for which the retry applies
    int game_id? {
      table = "game"
    }
  
    // Whether the retry has been officially granted
    bool granted?
  
    // Marks if the retry was already consumed
    bool used?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  tags = ["game_logic"]
}