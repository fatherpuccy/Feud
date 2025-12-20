// Query all game records
query game verb=GET {
  api_group = "Feud Gaming Platform"

  input {
  }

  stack {
    db.query game {
      return = {type: "list"}
    } as $game
  }

  response = $game
}