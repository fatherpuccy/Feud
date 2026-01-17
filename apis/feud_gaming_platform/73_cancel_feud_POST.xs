// Cancel an active feud
query cancel_feud verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int feud_id
  }

  stack {
    // Retrieve the feud record
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    // Ensure the feud exists
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found."
    }
  
    // Verify the authenticated user is the owner (seller) of the feud
    precondition ($feud.user_id == $auth.id) {
      error_type = "accessdenied"
      error = "You are not authorized to cancel this feud."
    }
  
    // Verify the feud is in a cancellable status ('active' covers both scheduled and running in this schema)
    // 'draft' status is implicitly excluded by this check
    precondition ($feud.status == "active") {
      error_type = "inputerror"
      error = "Only active feuds can be cancelled."
    }
  
    // Time-based validation for cancellation eligibility
    conditional {
      // 'Scheduled': Start time is in the future
      if ($feud.start_time > now) {
        // Allowed to cancel
      }
    
      // 'Active': Currently running (start time passed, but not yet ended)
      elseif (now < $feud.end_time) {
        // Allowed to cancel
      }
    
      // Otherwise, it has ended and cannot be cancelled
      else {
        throw {
          name = "inputerror"
          value = "Cannot cancel a feud that has already ended."
        }
      }
    }
  
    // Process refunds for any existing payments
    function.run "payment/refund_feud_payments" {
      input = {feud_id: $feud.id}
    }
  
    // Update the feud status to 'cancelled'
    db.edit feud {
      field_name = "id"
      field_value = $feud.id
      data = {status: "cancelled"}
    } as $cancelled_feud
  }

  response = $cancelled_feud
}