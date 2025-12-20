// Returns the current rank for a user in a specific game without requiring a new score submission.
query current_rank verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Game to evaluate.
    int game_id
  
    // Optional override; defaults to the authenticated user.
    int user_id?
  }

  stack {
    // Resolve target user (defaults to auth user).
    var $target_user_id {
      value = $auth.id
    }
  
    conditional {
      if ($input.user_id != null) {
        var.update $target_user_id {
          value = $input.user_id
        }
      }
    }
  
    // Prevent peeking at other users unless it is the same user.
    precondition ($target_user_id == $auth.id) {
      error_type = "accessdenied"
      error = "You can only view your own rank."
    }
  
    // Ensure game exists.
    db.get game {
      field_name = "id"
      field_value = $input.game_id
    } as $game
  
    precondition ($game != null) {
      error_type = "notfound"
      error = "Game not found."
    }
  
    // Pull all finished entries for this game ordered by best time.
    db.query game_room {
      where = $db.game_room.game_id == $input.game_id && $db.game_room.status == "finished"
      sort = {game_room.completion_time: "asc"}
      return = {type: "list"}
    } as $entries
  
    var $rank_found {
      value = null
    }
  
    var $best_time {
      value = null
    }
  
    var $attempts {
      value = null
    }
  
    var $position_counter {
      value = 1
    }
  
    var $total_players {
      value = 0
    }
  
    foreach ($entries) {
      each as $entry {
        conditional {
          if ($rank_found == null && $entry.user_id == $target_user_id) {
            var.update $rank_found {
              value = $position_counter
            }
          
            var.update $best_time {
              value = $entry.completion_time
            }
          
            var.update $attempts {
              value = $entry.attempt_number
            }
          }
        }
      
        var.update $position_counter {
          value = $position_counter + 1
        }
      }
    }
  
    // Total players processed equals the final counter minus one.
    var.update $total_players {
      value = $position_counter - 1
    }
  
    var $message {
      value = "Rank retrieved successfully."
    }
  
    conditional {
      if ($rank_found == null) {
        var.update $message {
          value = "No finished attempt found for this user in this game."
        }
      }
    }
  }

  response = {
    game_id      : $input.game_id
    user_id      : $target_user_id
    rank         : $rank_found
    best_time_ms : $best_time
    attempts     : $attempts
    total_players: $total_players
    game_status  : $game.status
    message      : $message
  }
}