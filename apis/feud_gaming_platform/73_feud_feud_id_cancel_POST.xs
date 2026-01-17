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
  
    // Verify the feud can be cancelled (must be active, not ended or cancelled)
    precondition ($feud.status == "active") {
      error_type = "inputerror"
      error = "Only active feuds can be cancelled."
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