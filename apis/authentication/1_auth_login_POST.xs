query "auth/login" verb=POST {
  api_group = "Authentication"

  input {
    email email filters=trim|lower
    text password
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:login:" + $input.email
        max_requests  : 5
        window_seconds: 60
      }
    } as $rl
  
    db.get user {
      field_name = "email"
      field_value = $input.email
    } as $user
  
    conditional {
      if ($user == null) {
        throw {
          name = "accessdenied"
          value = "Invalid Credentials."
        }
      }
    }
  
    security.check_password {
      text_password = $input.password
      hash_password = $user.password
    } as $pass_ok
  
    conditional {
      if ($pass_ok == false) {
        throw {
          name = "accessdenied"
          value = "Invalid Credentials."
        }
      }
    }
  
    // Block closed accounts
    precondition ($user.moderation_status == null || $user.moderation_status != "closed") {
      error_type = "accessdenied"
      error = "Account is closed."
    }
  
    security.create_auth_token {
      table = "user"
      extras = {}
      expiration = 86400
      id = $user.id
    } as $auth_token
  }

  response = {authToken: $auth_token}
}