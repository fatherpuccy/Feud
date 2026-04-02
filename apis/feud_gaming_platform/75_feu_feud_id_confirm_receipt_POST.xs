// Confirm receipt of the item (winner only)
query "feu/{feud_id}/confirm_receipt" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id to confirm
    int feud_id? filters=min:1
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:confirm:" + ($auth.id|to_text)
        max_requests  : 1
        window_seconds: 60
      }
    } as $rl
  
    // Idempotency: verify feud is in a confirmable state before entering the function
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud_check
  
    precondition ($feud_check != null) {
      error_type = "notfound"
      error = "Feud not found"
    }
  
    precondition ($feud_check.status == "completed") {
      error_type = "inputerror"
      error = "Feud is not in a confirmable state"
    }
  
    precondition ($feud_check.winner_feud_player_id == $auth.id) {
      error_type = "accessdenied"
      error = "Only the winner can confirm receipt"
    }
  
    function.run "feud/confirm_receipt" {
      input = {feud_id: $input.feud_id, winner_feud_player_id: $auth.id}
    } as $feud
  }

  response = $feud
}