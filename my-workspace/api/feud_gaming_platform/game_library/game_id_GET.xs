// Get a game library record
query "game_library/{game_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Game library id
    int game_id? filters=min:1
  }

  stack {
    db.get game_library {
      field_name = "id"
      field_value = $input.game_id
    } as $game
  
    precondition ($game != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $game
  guid = "gSGvIk-30esayUIIdSN7cUKuAmM"
}