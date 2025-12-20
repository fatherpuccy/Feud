// Add winner record
query winner verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    dblink {
      table = "winner"
    }
  }

  stack {
    db.add winner {
      data = {created_at: "now"}
    } as $winner
  }

  response = $winner
}