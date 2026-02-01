// Consume one retry for the authenticated user
query use_retry verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int feud_id?
  }

  stack {
    // Load authenticated user
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $me
  
    precondition ($me != null) {
      error_type = "inputerror"
      error = "User not found"
    }
  
    // Ensure retries are available
    precondition (($me.retries_available|first_notnull:0) > 0) {
      error_type = "inputerror"
      error = "No retries available"
    }
  
    // Decrement retries and optionally record usage
    db.edit user {
      field_name = "id"
      field_value = $me.id
      data = {
        retries_available: ($me.retries_available|first_notnull:0) - 1
      }
    } as $updated
  
    // Optionally create a retry_grants/uses record for auditing
    db.add "" {
      data = {
        user_id: $me.id
        feud_id: $input.feud_id
        used_at: "now"
      }
    } as $grant
  
    var $resp {
      value = {
        success          : true
        retries_remaining: $updated.retries_available
      }
    }
  }

  response = $resp
}