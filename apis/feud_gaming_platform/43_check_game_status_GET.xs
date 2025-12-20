// Create a response object that includes the updated game data, its current status, and time remaining.
// Retrieves game details, updates its status based on time windows, and calculates time remaining for upcoming games.
query check_game_status verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // ID of the game to retrieve and update status for.
    int game_id
  }

  stack {
    // Fetch the game record using the provided game_id.
    db.get game {
      field_name = "id"
      field_value = $input.game_id
    } as $game
  
    // Precondition: Ensure the game exists.
    precondition ($game != null) {
      error_type = "notfound"
      error = "Game not found."
    }
  
    // Initialize variables for current time, new status, and time remaining.
    var $current_time {
      value = now
    }
  
    var $new_status {
      value = $game.status
    }
  
    // Time remaining in milliseconds for upcoming games
    var $time_until_start_ms {
      value = null
    }
  
    // Implement logic to set the game's status based on current time and game windows.
    conditional {
      if ($current_time < $game.start_window) {
        // Game is upcoming
        var.update $new_status {
          value = "upcoming"
        }
      
        var.update $time_until_start_ms {
          value = $game.start_window - $current_time
        }
      }
    
      elseif ($current_time >= $game.start_window && $current_time <= $game.end_window) {
        // Game is active
        var.update $new_status {
          value = "active"
        }
      }
    
      else {
        // Game is closed
        var.update $new_status {
          value = "closed"
        }
      }
    }
  
    // Update the game table if the determined new status is different from the current status.
    conditional {
      if ($new_status != $game.status) {
        db.edit game {
          field_name = "id"
          field_value = $input.game_id
          data = {status: $new_status}
        } as $updated_game_record
      
        // Update the $game variable with the new status for the response.
        var.update $game {
          value = $updated_game_record
        }
      }
    }
  }

  response = {
    game_details       : $game
    current_status     : $new_status
    time_until_start_ms: $time_until_start_ms
  }
}