// Confirm receipt of the item (winner only)
query "feud/{feud_ref}/confirm_receipt" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id to confirm
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:confirm:" + ($auth.id|to_text)
        max_requests  : 1
        window_seconds: 60
      }
    } as $rl
  
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    // Idempotency: verify feud is in a confirmable state
    precondition ($feud.status == "completed") {
      error_type = "inputerror"
      error = "Feud is not in a confirmable state"
    }
  
    precondition ($feud.winner_feud_player_id == $auth.id) {
      error_type = "accessdenied"
      error = "Only the winner can confirm receipt"
    }
  
    function.run "feud/confirm_receipt" {
      input = {feud_id: $feud.id, winner_feud_player_id: $auth.id}
    } as $feud
  }

  response = $feud
}