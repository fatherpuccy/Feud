// Cancel an active feud
query "feud/{feud_ref}/cancel" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id to cancel
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
<<<<<<<
    function.run "feud/cancel_feud" {
      input = {feud_id: $feud.id, seller_user_id: $auth.id}
    } as $feud
=======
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
  
    // Verify the feud is in a cancellable status ('scheduled' or 'active')
    precondition ($feud.status == "scheduled" || $feud.status == "active") {
      error_type = "inputerror"
      error = "Only scheduled or active feuds can be cancelled."
    }
  
    // Validation for 'scheduled' status: must be before start time
    conditional {
      if ($feud.status == "scheduled" && $feud.start_time <= now) {
        throw {
          name = "inputerror"
          value = "Cannot cancel a scheduled feud that has already started."
        }
      }
    }
  
    // Validation for 'active' status: cancellation allowed even if start time passed
    // No specific time check needed for active status as per requirements
  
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
>>>>>>>
  }

  response = $feud
}