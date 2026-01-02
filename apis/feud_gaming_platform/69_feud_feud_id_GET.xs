// Get feud by id
query "feud/{feud_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Feud id
    int feud_id? filters=min:1
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $feud
}