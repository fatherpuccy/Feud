// Add game_pass record
query game_pass verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    dblink {
      table = "game_pass"
    }
  }

  stack {
    db.add game_pass {
      data = {created_at: "now"}
    } as $game_pass
  }

  response = $game_pass
}