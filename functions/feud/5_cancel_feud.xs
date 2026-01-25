// Cancel an active feud (before it closes)
function "feud/cancel_feud" {
  input {
    text feud_ref filters=trim|min:1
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
      value = "now"|to_timestamp|to_ms
    }
  
    // SAFE end_ms conversion (prevents ERROR_FATAL Not numeric)
    var $end_ms {
      value = null
    }
  
    conditional {
      if ($feud.end_time != null) {
        try_catch {
          try {
            var.update $end_ms {
              value = $feud.end_time|to_ms
            }
          }
        
          catch {
            // leave $end_ms null if conversion fails
          }
        }
      }
    }
  
    conditional {
      if ($end_ms != null && $now_ms >= $end_ms) {
        throw {
          name = "inputerror"
          value = "Cannot cancel a feud that has already ended."
        }
      }
    }
  
    // ISOLATE refund: if this is where it fails, you'll know immediately
    var $refund_result {
      value = {skipped: false}
    }
  
    try_catch {
      try {
        function.run "payment/refund_feud_payments" {
          input = {feud_id: $feud.id|to_int}
        } as $refund_result
      }
    
      catch {
        // If refund crashes, return a clear error instead of a fatal 500
        throw {
          name = "RefundFailed"
          value = "Refund step failed (check payment/refund_feud_payments)."
        }
      }
    }
  
    db.edit feud {
      field_name = "id"
      field_value = $feud.id
      data = {status: "cancelled"}
    } as $feud
  }

  response = {feud: $feud, refund: $refund_result}
}