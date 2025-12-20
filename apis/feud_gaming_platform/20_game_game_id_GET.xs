// Get game record
query "game/{game_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    int game_id? filters=min:1
  }

  stack {
    db.get game {
      field_name = "id"
      field_value = $input.game_id
    } as $game
  
    precondition ($game != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $game
}