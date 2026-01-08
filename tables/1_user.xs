table user {
  auth = true

  schema {
    int id
    timestamp created_at?=now
  
    // username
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
    image profile_picture?
    text stripe_account_id? filters=trim
    text referral_code?
    int referred_by? {
      table = "user"
    }
    int total_feuds?=0 filters=min:0
    decimal total_revenue_usd?=0 filters=min:0
    int total_players?=0 filters=min:0

    int total_games_played?
    int total_games_won?
    decimal total_earnings?
  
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
    {
      type : "btree|unique"
      field: [{name: "username", op: "asc"}]
    }
  ]
}
