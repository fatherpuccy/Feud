// Query all retry_grants records
query retry_grants verb=GET {
  api_group = "Feud Gaming Platform"

  input {
  }

  stack {
    db.query "" {
      return = {type: "list"}
    } as $retry_grants
  }

  response = $retry_grants
}