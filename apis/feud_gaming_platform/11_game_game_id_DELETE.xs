// Delete game record.
query "game/{game_id}" verb=DELETE {
  api_group = "Feud Gaming Platform"

  input {
    int game_id? filters=min:1
  }

  stack {
    db.del game {
      field_name = "id"
      field_value = $input.game_id
    }
  }

  response = null
}