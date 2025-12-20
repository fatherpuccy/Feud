// Finalizes game, distributes prizes, records platform revenue, and marks winners as paid
query finalize_game_prizes verb=POST {
  api_group = "Payment"
  auth = "user"

  input {
    // The ID of the game to finalize.
    // The unique identifier for the game to finalize.
    int game_id filters=min:1
  }

  stack {
    // Fetch game details to get prize pool and validate status.
    db.get game {
      field_name = "id"
      field_value = $input.game_id
    } as $game
  
    // Precondition: Ensure the game exists.
    precondition ($game != null) {
      error_type = "notfound"
      error = "Game not found."
    }
  
    // Precondition: Ensure the game is in a status ready for prize distribution (e.g., 'completed' or 'closed').
    precondition ($game.status == "completed" || $game.status == "closed") {
      error_type = "inputerror"
      error = "Game status is not 'completed' or 'closed'. Prizes cannot be distributed yet."
    }
  
    // Determine the effective total revenue, prioritizing the test input if provided.
    var $effective_total_revenue {
      value = $input.total_revenue
        |first_notnull:$game.total_revenue
    }
  
    // Calculate the prize pool (3/4 of total revenue).
    var $calculated_prize_pool {
      value = $effective_total_revenue * 0.75
    }
  
    // Precondition: Ensure the calculated prize pool is greater than 0 to allow prize distribution.
    precondition ($calculated_prize_pool > 0) {
      error_type = "inputerror"
      error = "Calculated prize pool is 0 or null. Prizes cannot be distributed."
    }
  
    // Retrieve all entries from game_room that are marked as winners for the given game.
    db.query game_room {
      where = $db.game_room.game_id == $input.game_id && $db.game_room.is_winner
      sort = {game_room.rank: "asc"}
      return = {type: "list"}
    } as $winners_list
  
    // Calculate the total number of winners.
    var $winners_count {
      value = $winners_list|count
    }
  
    // Precondition: Ensure there is at least one winner to distribute prizes.
    precondition ($winners_count > 0) {
      error_type = "inputerror"
      error = "No winners found for this game. Cannot distribute prizes."
    }
  
    // Calculate the prize amount for each winner.
    var $prize_per_winner {
      value = $calculated_prize_pool / $winners_count
    }
  
    // Calculate the platform's revenue (remaining 25%).
    var $platform_revenue_amount {
      value = $effective_total_revenue - $calculated_prize_pool
    }
  
    // Store the platform's revenue in the 'platform_revenue' table.
    db.add platform_revenue {
      data = {
        created_at: now
        game_id   : $input.game_id
        amount    : $platform_revenue_amount
        source    : "game_cut"
      }
    } as $platform_revenue_record
  
    // Initialize an array to store details of distributed prizes for the response.
    var $distributed_prizes {
      value = []
    }
  
    // Loop through each winner to record their prize and update related records.
    foreach ($winners_list) {
      each as $winner_room_entry {
        // Add a new entry to the 'winner' table for each winner.
        db.add winner {
          data = {
            created_at  : now
            rank        : $winner_room_entry.rank
            prize_amount: $prize_per_winner
            user_id     : $winner_room_entry.user_id
            game_id     : $input.game_id
          }
        } as $new_winner_record
      
        // --- Debug Log: Inspect values before recording payout ---
        debug.log {
          value = {
            prize_per_winner_value     : $prize_per_winner
            calculated_prize_pool_value: $calculated_prize_pool
            winners_count_value        : $winners_count
            new_payment_record_id      : $new_payment_record.id
          }
        }
      
        // --- End Debug Log ---
      
        // Add distributed prize details to the response array.
        array.push $distributed_prizes {
          value = {
            user_id          : $winner_room_entry.user_id
            rank             : $winner_room_entry.rank
            prize_amount     : $prize_per_winner
            winner_record_id : $new_winner_record.id
            payout_payment_id: $new_payment_record.id
          }
        }
      }
    }
  
    // Update the game's status to indicate prizes have been distributed.
    db.edit game {
      field_name = "id"
      field_value = $input.game_id
      data = {
        status       : "payout_completed"
        total_winners: $winners_count
        winner_prize : $prize_per_winner
      }
    } as $updated_game
  }

  response = {
    game_id                   : $input.game_id
    status                    : "payout_completed"
    total_winners             : $winners_count
    prize_per_winner          : $prize_per_winner
    distributed_prizes        : $distributed_prizes
    platform_revenue_record_id: $platform_revenue_record.id
    platform_revenue_amount   : $platform_revenue_amount
  }
}