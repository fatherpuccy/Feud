// Get feud by id (dedicated id route to avoid slug conflicts)
query "feud/id/{feud_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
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
    
      where = $db.feud.id == $input.feud_id && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed")
      return = {type: "single"}
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $feud
}
