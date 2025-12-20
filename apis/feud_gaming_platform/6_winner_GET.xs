// Query all winner records
query winner verb=GET {
  api_group = "Feud Gaming Platform"

  input {
  }

  stack {
    db.query winner {
      return = {type: "list"}
    } as $winner
  }

  response = $winner
}