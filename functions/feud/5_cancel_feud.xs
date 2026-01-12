// Cancel a feud before it starts
function "feud/cancel_feud" {
  input {
    // Feud id to cancel
    int feud_id
  
    // Seller user id requesting cancellation
    int seller_user_id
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
  
    precondition ($feud.seller_user_id == $input.seller_user_id) {
      error_type = "accessdenied"
      error = "Only the seller can cancel this feud"
    }
  
    // Allow cancellation if feud is in draft, scheduled, or active status
    precondition ($feud.status == "draft" || $feud.status == "scheduled" || $feud.status == "active") {
      error_type = "inputerror"
      error = "Feud cannot be cancelled at this stage (status: " ~ $feud.status ~ ")"
    }
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $start_ms {
      value = $feud.start_time|to_ms
    }
  
    // Remove the check for start time - allow cancellation even after start
    // precondition ($start_ms != null && $now_ms < $start_ms) {
    //   error_type = "inputerror"
    //   error = "Feud has already started"
    // }
  
    function.run "payment/refund_feud_payments" {
      input = {feud_id: $feud.id}
    } as $refund_result
  
    db.edit feud {
      field_name = "id"
      field_value = $feud.id
      data = {status: "cancelled"}
    } as $feud
  }

  response = {feud: $feud, refund: $refund_result}
}