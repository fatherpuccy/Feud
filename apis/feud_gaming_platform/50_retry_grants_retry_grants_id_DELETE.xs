// Delete retry_grants record.
query "retry_grants/{retry_grants_id}" verb=DELETE {
  api_group = "Feud Gaming Platform"

  input {
    int retry_grants_id? filters=min:1
  }

  stack {
    db.del retry_grants {
      field_name = "id"
      field_value = $input.retry_grants_id
    }
  }

  response = null
}