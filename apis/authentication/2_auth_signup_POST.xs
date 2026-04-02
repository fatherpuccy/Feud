// Signup and retrieve an authentication token
query "auth/signup" verb=POST {
  api_group = "Authentication"

  input {
    text username filters=trim
    email email filters=trim|lower
    password password filters=min:8|minAlpha:1|minDigit:1
    text first_name filters=trim
    text last_name filters=trim
    text phone filters=trim
    text country_of_residence filters=trim
    text address_line1 filters=trim
    text address_line2? filters=trim
    text city filters=trim
    text state_region filters=trim
    text postal_code filters=trim
    text referral? filters=trim
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:signup:" + $input.email
        max_requests  : 5
        window_seconds: 60
      }
    } as $rl
  
    db.get user {
      field_name = "email"
      field_value = $input.email
    } as $user
  
    precondition ($user == null) {
      error_type = "accessdenied"
      error = "This account is already in use."
    }
  
    db.get user {
      field_name = "username"
      field_value = $input.username
    } as $existing_username
  
    precondition ($existing_username == null) {
      error_type = "accessdenied"
      error = "This username is already in use."
    }
  
    db.add user {
      data = {
        created_at          : "now"
        username            : $input.username
        email               : $input.email
        password            : $input.password
        first_name          : $input.first_name
        last_name           : $input.last_name
        phone               : $input.phone
        country_of_residence: $input.country_of_residence
        address_line1       : $input.address_line1
        address_line2       : $input.address_line2
        city                : $input.city
        state_region        : $input.state_region
        postal_code         : $input.postal_code
      }
    } as $user
  
    security.create_auth_token {
      table = "user"
      extras = {}
      expiration = 86400
      id = $user.id
    } as $authToken
  }

  response = {authToken: $authToken}
}