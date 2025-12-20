// Checks if a user has a valid game pass for a specific game.
query game_pass_access verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // ID of the user to check game pass for
    int user_id {
      table = "user"
    }
  
    // ID of the game to check game pass for
    int game_id {
      table = "game"
    }
  }

  stack {
    // Query the game_pass table to count matching game passes for the user and game.
    db.query game_pass {
      where = $db.game_pass.user_id == $input.user_id && $db.game_pass.game_id == $input.game_id
      return = {type: "count"}
    } as $game_pass_count
  
    // Determine if the user has access based on the count of game passes.
    var $has_access {
      value = $game_pass_count > 0
    }
  }

  response = {has_access: $has_access}
}