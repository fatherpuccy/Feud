// Cancel an active feud (before it closes)
function "feud/cancel_feud" {
  input {
    text feud_ref filters=trim|min:1
    text user_id filters=trim|min:1
  }

  stack {
    var $user_id_int {
      value = $input.user_id|to_int
    }
  
    precondition ($user_id_int != null) {
      error_type = "inputerror"
      error = "user_id must be numeric"
    }
  
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    precondition ($feud.user_id == $user_id_int) {
      error_type = "accessdenied"
      error = "Only the seller can cancel this feud"
    }
  
    precondition ($feud.status == "active") {
      error_type = "inputerror"
      error = "Only active feuds can be cancelled"
    }
  
    var $now_ts {
      value = "now"|to_timestamp
    }
  
    conditional {
      if ($feud.end_time != null && $now_ts >= $feud.end_time) {
        throw {
          name = "inputerror"
          value = "Cannot cancel a feud that has already ended."
        }
      }
    }
  
    function.run "payment/refund_feud_payments" {
      input = {feud_id: $feud.id|to_int}
    } as $refund_result
  
    db.edit feud {
      field_name = "id"
      field_value = $feud.id
      data = {status: "cancelled"}
    } as $feud
  
    var $resp {
      value = {}
    }
  
    var.update $resp {
      value = $resp|set:"feud":$feud
    }
  
    var.update $resp {
      value = $resp|set:"refund":$refund_result
    }
  }

  response = $resp
  guid = "xQ5OW5QRPHBSvrTHvwRu0OhoTUQ"
}