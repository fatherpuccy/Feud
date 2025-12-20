// Edit game_pass record
query "game_pass/{game_pass_id}" verb=PATCH {
  api_group = "Feud Gaming Platform"

  input {
    int game_pass_id? filters=min:1
    dblink {
      table = "game_pass"
    }
  }

  stack {
    util.get_raw_input {
      encoding = "json"
      exclude_middleware = false
    } as $raw_input
  
    db.patch game_pass {
      field_name = "id"
      field_value = $input.game_pass_id
      data = `$input|pick:($raw_input|keys)`|filter_null|filter_empty_text
    } as $game_pass
  }

  response = $game_pass
}