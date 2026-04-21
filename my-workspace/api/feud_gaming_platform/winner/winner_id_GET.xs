// Get winner record
query "winner/{winner_id}" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int winner_id? filters=min:1
  }

  stack {
    db.get winner {
      field_name = "id"
      field_value = $input.winner_id
    } as $winner
  
    precondition ($winner != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $winner
  guid = "TAZ1gTB_4TJkZToWbd1iRyRhRGg"
}