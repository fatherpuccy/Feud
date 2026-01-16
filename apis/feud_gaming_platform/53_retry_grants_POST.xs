// Add retry_grants record
query retry_grants verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    dblink {
      table = ""
    }
  }

  stack {
    db.add "" {
      data = {created_at: "now"}
    } as $retry_grants
  }

  response = $retry_grants
}