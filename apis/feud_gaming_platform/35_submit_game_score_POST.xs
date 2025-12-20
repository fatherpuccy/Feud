// Submits a player's game score, identified by game_id and completion_time. This endpoint requires user authentication and verifies game pass ownership. It creates a new game room entry for the player's first attempt or updates an existing entry if the new score is better. The logic correctly handles attempt numbers, manages retries, updates user statistics, and recalculates player rankings for the game.
query submit_game_score verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // The ID of the game the score is being submitted for.
    int game_id
  
    // The player's completion time in milliseconds.
    int completion_time
  
    // Optional: Flag indicating if this attempt is a retry using a bonus. Defaults to false.
    bool is_retry?
  }

  stack {
    // Validate completion time to ensure it's a positive value.
    precondition ($input.completion_time > 0) {
      error_type = "inputerror"
      error = "Completion time must be a positive value."
    }
  
    // Fetch the authenticated user's details.
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $current_user
  
    // Fetch the game details to get max attempts and bonus settings.
    db.get game {
      field_name = "id"
      field_value = $input.game_id
    } as $game
  
    // Precondition: Ensure the game exists.
    precondition ($game != null) {
      error_type = "notfound"
      error = "Game not found."
    }
  
    // Step 1: Implement Game Pass Verification
    // Check if the user has an active game pass for this game.
    db.query game_pass {
      where = $db.game_pass.user_id == $auth.id && $db.game_pass.game_id == $input.game_id
      return = {type: "exists"}
    } as $has_game_pass
  
    precondition ($has_game_pass) {
      error_type = "access denied"
      error = "User does not have a game pass for this game."
    }
  
    // Fetch the player's existing game room entry for this game.
    db.query game_room {
      where = $db.game_room.user_id == $auth.id && $db.game_room.game_id == $input.game_id
      return = {type: "single"}
    } as $player_game_room_entry
  
    // Determine the next attempt number. Count all previous attempts for this user and game.
    db.query game_room {
      where = $db.game_room.user_id == $auth.id && $db.game_room.game_id == $input.game_id
      return = {type: "count"}
    } as $total_previous_attempts
  
    var $next_attempt_number {
      value = $total_previous_attempts + 1
    }
  
    var $final_attempt_number {
      value = $next_attempt_number
    }
  
    // Initialize flags for retry logic.
    var $is_bonus_retry_used {
      value = false
    }
  
    var $retries_consumed_in_this_attempt {
      value = 0
    }
  
    // Conditional logic for handling retries.
    conditional {
      if ($input.is_retry) {
        // Precondition: User must have retries available to use a bonus retry.
        precondition ($current_user.retries_available > 0) {
          error_type = "accessdenied"
          error = "No retries available."
        }
      
        // Precondition: A retry can only be used if the current attempt number exceeds max_attempts.
        precondition ($final_attempt_number > $game.max_attempts) {
          error_type = "inputerror"
          error = "Retry can only be used after exhausting initial attempts."
        }
      
        var.update $is_bonus_retry_used {
          value = true
        }
      
        var.update $retries_consumed_in_this_attempt {
          value = 1
        }
      }
    
      else {
        // Precondition: If not a retry, attempt number must be within the game's max attempts.
        precondition ($final_attempt_number <= $game.max_attempts) {
          error_type = "accessdenied"
          error = "All initial attempts exhausted. Consider using a retry if available."
        }
      }
    }
  
    // Update or create the game_room entry for the player.
    var $updated_game_room_entry {
      value = null
    }
  
    conditional {
      if ($player_game_room_entry != null) {
        // Only update if the new completion time is better (lower).
        precondition ($input.completion_time < $player_game_room_entry.completion_time) {
          error_type = "inputerror"
          error = "New completion time is not better than the existing record."
        }
      
        // Update the existing game_room entry.
        db.edit game_room {
          field_name = "id"
          field_value = $player_game_room_entry.id
          data = {
            status         : "finished"
            completion_time: $input.completion_time
            attempt_number : $final_attempt_number
            is_retry       : $input.is_retry
            bonus_used     : $is_bonus_retry_used
            retries_used   : ($player_game_room_entry.retries_used || 0) + $retries_consumed_in_this_attempt
          }
        } as $updated_game_room_entry
      }
    
      else {
        // Create a new game_room entry.
        db.add game_room {
          data = {
            game_id        : $input.game_id
            user_id        : $auth.id
            joined_at      : now
            status         : "finished"
            completion_time: $input.completion_time
            attempt_number : $final_attempt_number
            is_retry       : $input.is_retry
            bonus_used     : $is_bonus_retry_used
            retries_used   : $retries_consumed_in_this_attempt
            created_at     : now
          }
        } as $updated_game_room_entry
      }
    }
  
    // Update the user's total games played and retries available if a bonus retry was used.
    conditional {
      if ($is_bonus_retry_used) {
        db.edit user {
          field_name = "id"
          field_value = $auth.id
          data = {
            total_games_played: ($current_user.total_games_played + 1)
            retries_available : ($current_user.retries_available - 1)
          }
        } as $updated_user
      }
    
      else {
        db.edit user {
          field_name = "id"
          field_value = $auth.id
          data = {total_games_played: ($current_user.total_games_played + 1)}
        } as $updated_user
      }
    }
  
    // Recalculate ranks for all finished entries in the current game.
    db.query game_room {
      where = $db.game_room.game_id == $input.game_id && $db.game_room.status == "finished"
      sort = {game_room.completion_time: "asc"}
      return = {type: "list"}
    } as $all_finished_entries
  
    // Iterate through sorted entries and assign ranks.
    var $rank_counter {
      value = 1
    }
  
    foreach ($all_finished_entries) {
      each as $entry {
        db.edit game_room {
          field_name = "id"
          field_value = $entry.id
          data = {rank: $rank_counter}
        } as $updated_rank_entry
      
        var.update $rank_counter {
          value = $rank_counter + 1
        }
      }
    }
  
    // Re-fetch the player's updated game entry to include their final rank and attempt details.
    db.get game_room {
      field_name = "id"
      field_value = $updated_game_room_entry.id
    } as $final_player_entry
  }

  response = $final_player_entry
}