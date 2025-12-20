// Closes games that have passed their end window, updates their status, and triggers winner selection.
query auto_close_games verb=PATCH {
  api_group = "Feud Gaming Platform"

  input {
    // Optional ID of a specific game to close. If not provided, all eligible games will be closed.
    int game_id?
  }

  stack {
    // Initialize a variable to store the summary of processed games.
    var $processed_games_summary {
      value = []
    }
  
    // Retrieve games that are active and have passed their end window.
    db.query game {
      where = $db.game.status == "active" && $db.game.end_window <= now && $db.game.id ==? $input.game_id
      return = {type: "list"}
    } as $games_to_close
  
    // Iterate through each eligible game to close it and trigger winner selection.
    foreach ($games_to_close) {
      each as $current_game {
        var $closure_status {
          value = ""
        }
      
        var $closure_message {
          value = ""
        }
      
        // Wrap game update and winner selection in a try_catch block for robust error handling.
        try_catch {
          try {
            // Update the game status to 'closed'.
            db.edit game {
              field_name = "id"
              field_value = $current_game.id
              data = {status: "closed"}
            } as $updated_game
          
            // Log the successful game closure event.
            db.add game_log {
              data = {
                event_type  : "game_closed"
                game_id     : $current_game.id
                status      : "success"
                data_payload: {message: "Game status updated to closed."}
              }
            } as $game_closed_log
          
            // Call the internal API to auto-select winners for the closed game.
            api.request {
              url = $env.$api_baseurl ~ "/game/auto_select_winners"
              method = "POST"
              params = {}|set:"game_id":$current_game.id
              headers = []
                |push:("Authorization: Bearer " ~ $env.INTERNAL_API_KEY)
              timeout = 60
            } as $winner_selection_response
          
            // Log the winner selection attempt.
            db.add game_log {
              data = {
                event_type  : "winner_selection_attempt"
                game_id     : $current_game.id
                status      : ($winner_selection_response.status_code >= 200 && $winner_selection_response.status_code < 300) ? "success" : "failed"
                data_payload: $winner_selection_response.response
              }
            } as $winner_selection_log
          
            var.update $closure_status {
              value = "success"
            }
          
            var.update $closure_message {
              value = "Game closed and winner selection triggered."
            }
          }
        
          catch {
            // Log the failed game closure event.
            db.add game_log {
              data = {
                event_type  : "game_closed"
                game_id     : $current_game.id
                status      : "failed"
                data_payload: {
                error_message: $error.message
                error_code   : $error.code
                error_result : $error.result
              }
              }
            } as $game_closed_error_log
          
            // Update the game status to 'closure_failed' to mark it for manual review.
            db.edit game {
              field_name = "id"
              field_value = $current_game.id
              data = {status: "closure_failed"}
            } as $failed_game_update
          
            var.update $closure_status {
              value = "failed"
            }
          
            var.update $closure_message {
              value = "Failed to close game or select winners: " ~ $error.message
            }
          }
        
          finally {
            // Add the outcome of this game's closure to the summary list.
            array.push $processed_games_summary {
              value = {
                game_id: $current_game.id
                status : $closure_status
                message: $closure_message
              }
            }
          }
        }
      }
    }
  
    // Prepare the final response summarizing all processed games.
    var $response_summary {
      value = ```
        {
          total_games_processed: $processed_games_summary|count
          successfully_closed  : $processed_games_summary|filter:$this.status == "success"|count
          failed_closures      : $processed_games_summary|filter:$this.status == "failed"|count
          details              : $processed_games_summary
        }
        ```
    }
  }

  response = $response_summary
}