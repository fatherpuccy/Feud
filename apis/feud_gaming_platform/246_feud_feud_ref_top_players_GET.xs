// Get top fastest players for a feud based on paid entry best times
query "feud/{feud_ref}/top_players" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Feud slug or id
    text feud_ref filters=trim|min:1
  
    // Number of top players to return (max 100)
    int limit?=10 filters=min:1|max:100
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found"
    }
  
    // Authoritative leaderboard source:
    // paid entries only, ordered by fastest recorded paid run.
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $feud.id && $db.feud_entry.status == "paid" && $db.feud_entry.best_time_ms != null
      sort = {feud_entry.best_time_ms: "asc"}
      return = {type: "list"}
    } as $entries
  
    var $top_players {
      value = []
    }
  
    foreach ($entries|slice:0:$input.limit) {
      each as $entry {
        db.query feud_player {
          where = $db.feud_player.id == $entry.feud_player_id && $db.feud_player.feud_id == $feud.id
          return = {type: "single"}
        } as $player
      
        conditional {
          if ($player != null) {
            array.push $top_players {
              value = {
                id          : $player.id
                feud_id     : $player.feud_id
                username    : $player.username
                full_name   : $player.full_name
                best_time_ms: $entry.best_time_ms
              }
            }
          }
        }
      }
    }
  
    // Return top players
    var $response {
      value = $top_players
    }
  }

  response = $response[""]
}
