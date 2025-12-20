// Get retry_grants record
query "retry_grants/{retry_grants_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    int retry_grants_id? filters=min:1
  }

  stack {
    db.get retry_grants {
      field_name = "id"
      field_value = $input.retry_grants_id
    } as $retry_grants
  
    precondition ($retry_grants != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $retry_grants
}