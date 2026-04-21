// Edit winner record
query "winner/{winner_id}" verb=PATCH {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int winner_id? filters=min:1
    dblink {
      table = "winner"
    }
  }

  stack {
    util.get_raw_input {
      encoding = "json"
      exclude_middleware = false
    } as $raw_input
  
    db.patch winner {
      field_name = "id"
      field_value = $input.winner_id
      data = `$input|pick:($raw_input|keys)`|filter_null|filter_empty_text
    } as $winner
  }

  response = $winner
  guid = "_3_6oiI_Rshl7SijGnNrMMaowaw"
}