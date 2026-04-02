// Submit a feud attempt time for a specific player (no user auth required)
query "feud/{feud_id}/player/{player_id}/attempt" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
  
    // Completion time in milliseconds
    int time_ms filters=min:1
  
    // Session token issued at login/registration — required to prevent arbitrary score injection
    text player_token filters=trim|min:1
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:attempt:p:" + ($input.player_id|to_text) + ":" + ($input.feud_id|to_text)
        max_requests  : 10
        window_seconds: 60
      }
    } as $rl
  
    // Validate player identity via session token before accepting any score
    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player
  
    precondition ($player != null && $player.feud_id == $input.feud_id && ($player.session_token|first_notnull:"") != "" && $player.session_token == $input.player_token) {
      error_type = "unauthorized"
      error = "Invalid or missing player session token"
    }
  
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