// Get feud by id
query "feud/{feud_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Feud id
    int feud_id? filters=min:1
  }

  stack {
    db.query feud {
      where = $db.feud.id == $input.feud_id
      join = {
        game: {
          table: "game"
          where: $db.feud.game_id == $db.game.id
        }
      }
      eval = {
        game: $db.game
      }
      return = {
        type: "single"
      }
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $feud
}