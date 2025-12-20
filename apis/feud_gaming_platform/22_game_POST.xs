// Add game record
query game verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    dblink {
      table = "game"
    }
  }

  stack {
    db.add game {
      data = {created_at: "now"}
    } as $game
  }

  response = $game
}