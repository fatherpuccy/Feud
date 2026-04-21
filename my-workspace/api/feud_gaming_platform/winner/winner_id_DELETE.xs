// Delete winner record.
query "winner/{winner_id}" verb=DELETE {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int winner_id? filters=min:1
  }

  stack {
    db.del winner {
      field_name = "id"
      field_value = $input.winner_id
    }
  }

  response = null
  guid = "xJKOOHwP2leXgAM0jsb6TOlWgfI"
}