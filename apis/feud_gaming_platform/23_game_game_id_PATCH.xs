// Edit game record
query "game/{game_id}" verb=PATCH {
  api_group = "Feud Gaming Platform"

  input {
    int game_id? filters=min:1
    dblink {
      table = "game"
    }
  }

  stack {
    util.get_raw_input {
      encoding = "json"
      exclude_middleware = false
    } as $raw_input
  
    db.patch game {
      field_name = "id"
      field_value = $input.game_id
      data = `$input|pick:($raw_input|keys)`|filter_null|filter_empty_text
    } as $game
  }

  response = $game
}