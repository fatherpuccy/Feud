// Add game_room record
query game_room verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    dblink {
      table = "game_room"
    }
  }

  stack {
    db.add game_room {
      data = {created_at: "now"}
    } as $game_room
  }

  response = $game_room
}