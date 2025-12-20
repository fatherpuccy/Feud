table user {
  auth = true

  schema {
    int id
    timestamp created_at?=now
  
    // username
    text username? filters=trim
  
    email? email filters=trim|lower
    password? password filters=min:8|minAlpha:1|minDigit:1
    text name filters=trim
  
    // user profile picture
    image? profile_picture?
  
    // user bio
    text bio? filters=trim
  
    text referral_code?
    int total_games_played?
    int total_games_won?
    decimal total_earnings?
    int referred_by? {
      table = "user"
    }
  
    // number of game passes per user
    int[] relation_to_gamepass? {
      table = "game_pass"
    }
  
    // Total number of retries a user has accumulated from all approved referrals. Defaults to 0.
    int total_retries_earned?
  
    // Number of retries currently available for the user to use. Defaults to 0.
    int retries_available?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
    {type: "btree|unique", field: [{name: "email", op: "asc"}]}
  ]
}