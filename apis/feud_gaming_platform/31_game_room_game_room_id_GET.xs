// Get game_room record
query "game_room/{game_room_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    int game_room_id? filters=min:1
  }

  stack {
    db.get game_room {
      field_name = "id"
      field_value = $input.game_room_id
    } as $game_room
  
    precondition ($game_room != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $game_room
}