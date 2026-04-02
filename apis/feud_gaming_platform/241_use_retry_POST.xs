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
  
    // Ensure attempts are available
    precondition (($me.attempts_available|first_notnull:0) > 0) {
      error_type = "inputerror"
      error = "No attempts available"
    }
  
    // Decrement attempts and optionally record usage
    db.edit user {
      field_name = "id"
      field_value = $me.id
      data = {
        attempts_available: ($me.attempts_available|first_notnull:0) - 1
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
        success           : true
        attempts_remaining: $updated.attempts_available
      }
    }
  }

  response = $resp
}