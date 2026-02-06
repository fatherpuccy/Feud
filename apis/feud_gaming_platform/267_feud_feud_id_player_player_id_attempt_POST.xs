// Submit a feud attempt time for a specific player (no user auth required)
query "feud/{feud_id}/player/{player_id}/attempt" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
  
    // Completion time in milliseconds
    int time_ms filters=min:1
  }

  stack {
    function.run "feud/submit_attempt" {
      input = {
        feud_id       : $input.feud_id
        feud_player_id: $input.player_id
        time_ms       : $input.time_ms
      }
    } as $entry
  }

  response = $entry
}