// Identifies top 50 fastest players as winners and triggers prize payout.
query auto_select_winners verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // The ID of the completed game
    int game_id
  
    // Number of winners (e.g. 50)
    int max_winners
  }

  stack {
    // Get game details to retrieve prize_pool
    db.get game {
      field_name = "id"
      field_value = $input.game_id
    } as $game_details
  
    // Retrieve the 50 fastest players for the specified game
    db.query game_room {
      where = $db.game_room.game_id == $input.game_id && $db.game_room.status == "completed" && $db.game_room.completion_time != null
      sort = {game_room.completion_time: "asc"}
      return = {type: "list", paging: {page: 1, per_page: 50}}
    } as $top_players
  
    // Mark the identified top players as winners
    foreach ($top_players) {
      each as $winner {
        db.edit game_room {
          field_name = "id"
          field_value = $winner.id
          data = {is_winner: true, status: "winner"}
        } as $updated_game_room_entry
      }
    }
  
    // Finalize game prizes by calling an external API
    api.request {
      url = "https://xjis-hj9i-gafl.n7e.xano.io/api:EJJ0vu-B/finalize_game_prizes"
      method = "POST"
      params = {
        game_id    : $input.game_id
        total_prize: $game_details.prize_pool
      }
    } as $distribute_result
  
    // The API response will be the list of top players, as defined in the response block.
    // No explicit return statement needed here.
  }

  response = $top_players
  tags = ["game"]
}