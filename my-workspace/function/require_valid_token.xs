// Validate that a token matches the stored token and is not expired
function require_valid_token {
  input {
    text stored_token
    timestamp expires_at
    text token
  }

  stack {
    // token must be present
    precondition ($input.token != null) {
      error_type = "badrequest"
      error = "Token is required."
    }
  
    // token must match
    precondition ($input.token == $input.stored_token) {
      error_type = "notfound"
      error = "Invalid confirmation token."
    }
  
    // expiry check
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $exp_ms {
      value = $input.expires_at|to_ms
    }
  
    precondition ($now_ms <= $exp_ms) {
      error_type = "badrequest"
      error = "Confirmation token has expired."
    }
  }

  response = true
  guid = "ZZF1v_hUWY8ed8-428XJhX_z7P8"
}