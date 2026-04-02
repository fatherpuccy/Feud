// Open a dispute for a feud
query "feu/{feud_id}/dispute" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id to dispute
    int feud_id? filters=min:1
  
    // Reason for the dispute
    text reason filters=trim|min:1
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:dispute:" + ($auth.id|to_text)
        max_requests  : 1
        window_seconds: 60
      }
    } as $rl
  
    function.run "feud/open_dispute" {
      input = {
        feud_id              : $input.feud_id
        winner_feud_player_id: $auth.id
        reason               : $input.reason
      }
    } as $dispute
  }

  response = $dispute
}