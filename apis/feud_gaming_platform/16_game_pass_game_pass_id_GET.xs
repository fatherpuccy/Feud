// Get game_pass record
query "game_pass/{game_pass_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    int game_pass_id? filters=min:1
  }

  stack {
    db.get game_pass {
      field_name = "id"
      field_value = $input.game_pass_id
    } as $game_pass
  
    precondition ($game_pass != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $game_pass
}