table game {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    text title?
    text description?
  
    // start window of the game
    timestamp? start_window?
  
    // game end time
    timestamp? end_window?
  
    // game status
    text status? filters=trim
  
    // Stores a video related to the game.
    video video?
  
    // Stores a picture of the game.
    image picture?
  
    // the game entry fee
    int entry_fee?
  
    int total_players?
    decimal total_revenue?
    decimal prize_pool?
  
    // winner prize
    int winner_prize?
  
    int total_winners?
  
    // relationship between games and the game passes
    int[] relation_to_gamepass? {
      table = "game_pass"
    }
  
    // If true, referrals can grant extra attempts.
    bool attempt_bonus_enabled?=true
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]
}