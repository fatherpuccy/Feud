// Confirm receipt of the item and release payout to seller
function "feud/confirm_receipt" {
  input {
    int feud_id
    int winner_feud_player_id
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }
  
    precondition (($feud.status|trim) == "completed") {
      error_type = "inputerror"
      error = "Feud is not completed"
    }
  
    precondition ($feud.winner_feud_player_id == $input.winner_feud_player_id) {
      error_type = "accessdenied"
      error = "Only the winner can confirm receipt"
    }
  
    // Idempotency: if the order for this feud is already confirmed, return success without re-firing payout
    db.query feud_order {
      where = $db.feud_order.feud_id == $input.feud_id && $db.feud_order.confirmed_at != null
      return = {type: "single"}
    } as $already_confirmed_order
  
    precondition ($already_confirmed_order == null) {
      error_type = "inputerror"
      error = "Receipt has already been confirmed for this feud"
    }
  
    // Release payout to seller (90/10 split via payment provider)
    var $payout {
      value = null
    }
  
    try_catch {
      try {
        function.run "payment/release_feud_payout" {
          input = {feud_id: $feud.id}
        } as $payout
      }
    
      catch {
        var $payout_error {
          value = $error.message
            |first_notnull:$error.result
            |first_notnull:"Payout release failed"
        }
      
        throw {
          name = "PayoutError"
          value = $payout_error
        }
      }
    }
  
    db.edit feud {
      field_name = "id"
      field_value = $feud.id
      data = {status: "completed"}
    } as $feud
  }

  response = {feud: $feud, payout: $payout}
  guid = "vEyz8cPT_--Qtt1BIpOqkggUH_I"
}