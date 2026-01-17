// Creates a new feud with a selected template
query feud verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Title of the feud
    text title filters=trim
  
    // Description of the feud
    text description filters=trim
  
    // ID of the game
    int game_id {
      table = "game_library"
    }
  
    // Start time of the feud
    timestamp start_time
  
    // End time of the feud
    timestamp end_time
  
    // Entry fee in USD
    decimal entry_fee_usd? filters=min:0
  
    // Number of players
    int players_count? filters=min:0
  }

  stack {
    // Create the feud record without template selection logic
    db.add feud {
      data = {
        user_id      : $auth.id
        title        : $input.title
        description  : $input.description
        game_id      : $input.game_id
        start_time   : $input.start_time
        end_time     : $input.end_time
        entry_fee_usd: $input.entry_fee_usd
        players_count: $input.players_count
        status       : "draft"
      }
    } as $new_feud
  }

  response = $new_feud
}