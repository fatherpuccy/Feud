// Confirm receipt of the item and complete the feud
function "feud/confirm_receipt" {
  input {
    // Feud id to confirm
    int feud_id
  
    // Winner user id confirming receipt
    int winner_user_id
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
  
    precondition ($feud.status == "pending_confirmation") {
      error_type = "inputerror"
      error = "Feud is not pending confirmation"
    }
  
    precondition ($feud.winner_user_id == $input.winner_user_id) {
      error_type = "accessdenied"
      error = "Only the winner can confirm receipt"
    }
  
    function.run "" {
      input = {feud_id: $feud.id}
    } as $payout
  
    db.edit feud {
      field_name = "id"
      field_value = $feud.id
      data = {status: "completed"}
    } as $feud
  }

  response = {feud: $feud, payout: $payout}
}