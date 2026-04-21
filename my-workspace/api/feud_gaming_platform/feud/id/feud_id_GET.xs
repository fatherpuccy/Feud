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
  
    db.query feud_player {
      where = $db.feud_player.feud_id == $feud.id
      return = {type: "count"}
    } as $registered_player_count
  
    db.query feud_attempt {
      where = $db.feud_attempt.feud_id == $feud.id
      return = {type: "count"}
    } as $recorded_attempt_count
  }

  response = $feud
    |set:"players_count":$registered_player_count
    |set:"attempts_count":$recorded_attempt_count
    |set:"has_recorded_attempts":$recorded_attempt_count > 0
  guid = "MrgNsU4osApbBvXcVt66YTOAWlM"
}