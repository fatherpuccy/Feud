// Signup and retrieve an authentication token
query "auth/signup" verb=POST {
  api_group = "Authentication"

  input {
    text name?
    email email? filters=trim|lower
    text password?
    text phone? filters=trim
    text cuisine_type? filters=trim
    text description? filters=trim
  }

  stack {
    // Check if a restaurant record with that email exists
    db.get restaurant {
      field_name = "email"
      field_value = $input.email
    } as $restaurant
  
    // Verify that the email being used to sign up is unique
    precondition ($restaurant == null) {
      error_type = "accessdenied"
      error = "This account is already in use."
    }
  
    // Create a new restaurant record
    db.add restaurant {
      data = {
        created_at  : "now"
        name        : $input.name
        email       : $input.email
        password    : $input.password
        phone       : $input.phone
        cuisine_type: $input.cuisine_type
        description : $input.description
      }
    } as $restaurant
  
    // Create an authentication token
    security.create_auth_token {
      table = "restaurant"
      extras = {}
      expiration = 86400
      id = $restaurant.id
    } as $authToken
  
    // Create an event log for signup
    function.run "Getting Started Template/create_event_log" {
      input = {
        user_id   : $restaurant.id
        account_id: 0
        action    : "signup"
        metadata  : $restaurant
      }
    } as $event_log
  }

  response = {authToken: $authToken, restaurant_id: $restaurant.id}
  tags = ["xano:quick-start"]
  guid = "rUG4j5xdPgFjFGPIKXqnl6q3lKo"
}