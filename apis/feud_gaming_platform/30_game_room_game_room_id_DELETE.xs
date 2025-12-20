// Delete game_room record.
query "game_room/{game_room_id}" verb=DELETE {
  api_group = "Feud Gaming Platform"

  input {
    int game_room_id? filters=min:1
  }

  stack {
    db.del game_room {
      field_name = "id"
      field_value = $input.game_room_id
    }
  }

  response = null
}