// Cancel an active feud (before it closes)
function "feud/cancel_feud" {
  input {
    // Feud slug or id to cancel
    text feud_ref filters=trim|min:1
  
    // User id requesting cancellation
    int user_id
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    precondition ($feud.user_id == $input.user_id) {
      error_type = "accessdenied"
      error = "Only the seller can cancel this feud"
    }
  
    precondition ($feud.status == "active") {
      error_type = "inputerror"
      error = "Only active feuds can be cancelled"
    }
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $end_ms {
      value = $feud.end_time|to_ms
    }
  
    conditional {
      if ($end_ms != null && $now_ms >= $end_ms) {
        throw {
          name = "inputerror"
          value = "Cannot cancel a feud that has already ended."
        }
      }
    }
  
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