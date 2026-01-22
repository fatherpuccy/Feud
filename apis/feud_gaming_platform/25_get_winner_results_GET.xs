// Retrieve winner details for a feud after it ends. Persists the top record into the winner table once.
query get_winner_results verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud to inspect
    int feud_id filters=min:1
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found."
    }
  
    // Only allowed after the feud is no longer active.
    precondition ($feud.status != "active" && $feud.status != "draft") {
      error_type = "inputerror"
      error = "Feud has not ended yet."
    }
  
    // Pull all paid entries with a recorded best time.
    db.query feud_entry {
      join = {
        user_join: {
          table: "user"
          where: $db.feud_entry.user_id == $db.user.id
        }
      }
    
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.best_time_ms != null && $db.feud_entry.status == "paid"
      sort = {feud_entry.best_time_ms: "asc"}
      eval = {
        feud_id     : $db.feud_entry.feud_id
        user_id     : $db.feud_entry.user_id
        best_time_ms: $db.feud_entry.best_time_ms
        username    : $db.user.username
        full_name   : $db.user.username
      }
    
      return = {type: "list"}
    } as $entries
  
    // Add rank numbers
    var $ranked_results {
      value = []
    }
  
    var $position {
      value = 1
    }
  
    foreach ($entries) {
      each as $row {
        array.push $ranked_results {
          value = $row|set:"rank":$position
        }
      
        var.update $position {
          value = $position + 1
        }
      }
    }
  
    // Persist top entry into winner table if not already present and fetch winner details.
    var $top_entry {
      value = $ranked_results|first
    }
  
    var $winner_details {
      value = null
    }
  
    conditional {
      if ($top_entry != null) {
        db.query winner {
          where = $db.winner.feud_id == $input.feud_id && $db.winner.user_id == $top_entry.user_id
          return = {type: "list"}
        } as $existing_win
      
        conditional {
          if (($existing_win|count) == 0) {
            db.add winner {
              data = {
                feud_id     : $input.feud_id
                user_id     : $top_entry.user_id
                rank        : 1
                best_time_ms: $top_entry.best_time_ms
                prize_amount: null
              }
            } as $winner_record
          }
        }
      
        db.query feud_player {
          where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.player_id == $top_entry.user_id
          return = {type: "list"}
        } as $player_rows
      
        var $player {
          value = $player_rows|first
        }
      
        var.update $winner_details {
          value = {
            feud_id           : $input.feud_id
            user_id           : $top_entry.user_id
            rank              : 1
            best_time_ms      : $top_entry.best_time_ms
            username          : $player.username
            full_name         : $player.full_name
            email             : $player.email
            address           : $player.address
            phone             : $player.phone
            referral_code     : $player.referral_code
            referrer_code_used: $player.referrer_code_used
          }
        }
      }
    }
  }

  response = {
    feud_id  : $input.feud_id
    winner   : $winner_details
    standings: $ranked_results
  }

  tags = ["winner"]
}