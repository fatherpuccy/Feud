// Query all game_pass records
query game_pass verb=GET {
  api_group = "Feud Gaming Platform"

  input {
  }

  stack {
    db.query game_pass {
      return = {type: "list"}
    } as $game_pass
  }

  response = $game_pass
}