// Query all game_room records
query game_room verb=GET {
  api_group = "Feud Gaming Platform"

  input {
  }

  stack {
    db.query game_room {
      return = {type: "list"}
    } as $game_room
  }

  response = $game_room
}