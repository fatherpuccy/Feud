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
    json profile_picture?
    text stripe_account_id? filters=trim
    text centrobill_consumer_id? filters=trim
    text centrobill_payment_account_id? filters=trim
    enum centrobill_payout_method? {
      values = ["payment_account_id", "sepa"]
    }
  
    enum centrobill_payout_status? {
      values = ["not_set", "pending", "ready", "error"]
    }
  
    timestamp centrobill_payout_ready_at?
    text centrobill_last_error? filters=trim
    int total_feuds? filters=min:0
    int total_players? filters=min:0
  
    // Moderation status for sellers
    enum moderation_status?=active {
      values = ["active", "flagged", "closed"]
    }
  
    int flag_count? filters=min:0
    timestamp last_flagged_at?
    timestamp closed_at?
  
    // Text field for the user to share information about themselves.
    text about_me? filters=trim
  
    json total_revenue_by_currency?
    text google_sub? filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
    {type: "btree|unique", field: [{name: "email", op: "asc"}]}
    {
      type : "btree|unique"
      field: [{name: "username", op: "asc"}]
    }
    {type: "btree", field: [{name: "google_sub", op: "asc"}]}
  ]
}