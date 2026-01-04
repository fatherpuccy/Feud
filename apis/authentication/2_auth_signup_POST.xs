// Signup and retrieve an authentication token
query "auth/signup" verb=POST {
  api_group = "Authentication"

  input {
    text username
    email email filters=trim|lower
    text password
    text first_name
    text last_name
    text phone
    text country_of_residence
    text address_line1
    text address_line2?
    text city
    text state_region
    text postal_code
    text referral_code?
    int referred_by?
    int total_games_played?
    int total_games_won?
    decimal total_earnings?
    int[] relation_to_gamepass?
    int total_retries_earned?
    int retries_available?
  }

  stack {
    db.get user {
      field_name = "email"
      field_value = $input.email
    } as $user
  
    precondition ($user == null) {
      error_type = "accessdenied"
      error = "This account is already in use."
    }
  
    db.add user {
      data = {
        created_at           : "now"
        username             : $input.username
        email                : $input.email
        password             : $input.password
        first_name           : $input.first_name
        last_name            : $input.last_name
        phone                : $input.phone
        country_of_residence : $input.country_of_residence
        address_line1        : $input.address_line1
        address_line2        : $input.address_line2
        city                 : $input.city
        state_region         : $input.state_region
        postal_code          : $input.postal_code
        referral_code        : $input.referral_code
        referred_by          : $input.referred_by
        total_games_played   : $input.total_games_played
        total_games_won      : $input.total_games_won
        total_earnings       : $input.total_earnings
        relation_to_gamepass : $input.relation_to_gamepass
        total_retries_earned : $input.total_retries_earned
        retries_available    : $input.retries_available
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
