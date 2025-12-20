// Delete game_pass record.
query "game_pass/{game_pass_id}" verb=DELETE {
  api_group = "Feud Gaming Platform"

  input {
    int game_pass_id? filters=min:1
  }

  stack {
    db.del game_pass {
      field_name = "id"
      field_value = $input.game_pass_id
    }
  }

  response = null
}