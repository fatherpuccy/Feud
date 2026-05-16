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

    // Load feud to check if it is free
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud

    conditional {
      if ($feud.is_free != true) {
        // Paid feud: ensure attempts are available and decrement
        precondition (($me.attempts_available|first_notnull:0) > 0) {
          error_type = "inputerror"
          error = "No attempts available"
        }

        db.edit user {
          field_name = "id"
          field_value = $me.id
          data = {
            attempts_available: ($me.attempts_available|first_notnull:0) - 1
          }
        } as $updated
      }
    }

    // retry_grants table not yet created — skip audit insert
    var $grant {
      value = null
    }

    var $resp {
      value = {
        success           : true
        attempts_remaining: $updated.attempts_available|first_notnull:($me.attempts_available|first_notnull:0)
      }
    }
  }

  response = $resp
  guid = "hGTuYNhZLFx4huRVfh6lQeIMQF8"
}