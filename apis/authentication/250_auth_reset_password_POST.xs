// Reset password using emailed token (unauthenticated)
query "auth/reset_password" verb=POST {
  api_group = "Authentication"

  input {
    text token filters=trim|min:8
    password password filters=min:8|minAlpha:1|minDigit:1
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:reset:" + ($input.token|first_notnull:"")
        max_requests  : 3
        window_seconds: 60
      }
    } as $rl
  
    var $token_hash {
      value = ($input.token|trim)|sha256
    }
  
    db.query password_reset_token {
      where = $db.password_reset_token.token_hash == $token_hash
      return = {type: "single"}
    } as $reset_token
  
    precondition ($reset_token != null) {
      error_type = "accessdenied"
      error = "Invalid or expired reset link."
    }
  
    precondition ($reset_token.used_at == null) {
      error_type = "accessdenied"
      error = "Reset link already used."
    }
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $exp_ms {
      value = $reset_token.expires_at|to_ms
    }
  
    precondition ($exp_ms != null && $now_ms <= $exp_ms) {
      error_type = "accessdenied"
      error = "Reset link expired."
    }
  
    db.get user {
      field_name = "id"
      field_value = $reset_token.user_id
    } as $user
  
    precondition ($user != null) {
      error_type = "notfound"
      error = "User not found."
    }
  
    db.edit user {
      field_name = "id"
      field_value = $user.id
      data = {password: $input.password}
    } as $updated_user
  
    var $now_ts {
      value = "now"|to_timestamp
    }
  
    db.edit password_reset_token {
      field_name = "id"
      field_value = $reset_token.id
      data = {used_at: $now_ts}
    } as $token_used
  
    var $out {
      value = {ok: true}
    }
  }

  response = $out
  tags = ["auth", "password_reset"]
}