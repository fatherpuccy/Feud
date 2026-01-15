// Get feud by id
query "feud/{feud_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Feud id
    int feud_id? filters=min:1
  }

  stack {
    db.query feud {
      join = {
        game_library: {
          table: "game_library"
          where: $db.feud.game_id == $db.game_library.id
        }
        user        : {table: "user", where: $db.feud.user_id == $db.user.id}
      }
    
      where = $db.feud.id == $input.feud_id
      eval = {game_library: $db.game_library, user_id: $db.{}}
      return = {type: "single"}
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $feud
}