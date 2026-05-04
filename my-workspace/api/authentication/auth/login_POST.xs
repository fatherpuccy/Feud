// Login and retrieve an authentication token for a restaurant owner
query "auth/login" verb=POST {
  api_group = "Authentication"

  input {
    email email? filters=trim|lower
    text password?
  }

  stack {
    // Get the restaurant record via email
    db.get restaurant {
      field_name = "email"
      field_value = $input.email
      output = [
        "id"
        "created_at"
        "name"
        "email"
        "password"
        "phone"
        "cuisine_type"
        "description"
      ]
    } as $restaurant
  
    // Check to make sure a restaurant with that email exists
    precondition ($restaurant != null) {
      error_type = "accessdenied"
      error = "Invalid Credentials."
    }
  
    // Check that the password matches the hashed password
    security.check_password {
      text_password = $input.password
      hash_password = $restaurant.password
    } as $pass_result
  
    // Verify that the password check passed
    precondition ($pass_result) {
      error_type = "accessdenied"
      error = "Invalid Credentials."
    }
  
    // Create an authentication token
    security.create_auth_token {
      table = "restaurant"
      extras = {}
      expiration = 86400
      id = $restaurant.id
    } as $authToken
  
    // Create an event log for login
    function.run "Getting Started Template/create_event_log" {
      input = {
        user_id   : $restaurant.id
        account_id: 0
        action    : "login"
        metadata  : $restaurant
      }
    } as $event_log
  }

  response = {authToken: $authToken, restaurant_id: $restaurant.id}
  tags = ["xano:quick-start"]
  guid = "g6E8E2wr8FPWccUg-4Qqxu2csFg"
}