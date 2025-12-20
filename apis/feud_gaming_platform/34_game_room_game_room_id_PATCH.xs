// Edit game_room record
query "game_room/{game_room_id}" verb=PATCH {
  api_group = "Feud Gaming Platform"

  input {
    int game_room_id? filters=min:1
    dblink {
      table = "game_room"
    }
  }

  stack {
    util.get_raw_input {
      encoding = "json"
      exclude_middleware = false
    } as $raw_input
  
    db.patch game_room {
      field_name = "id"
      field_value = $input.game_room_id
      data = `$input|pick:($raw_input|keys)`|filter_null|filter_empty_text
    } as $game_room
  }

  response = $game_room
}