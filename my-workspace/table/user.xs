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
    text address_line1? filters=trim
    text address_line2? filters=trim
    text city? filters=trim
    text state_region? filters=trim
    text postal_code? filters=trim
    json profile_picture?
    json cover_picture?
    text stripe_account_id? filters=trim
    int total_feuds? filters=min:0
    int total_players? filters=min:0
  
    // Moderation status for sellers
    enum moderation_status?=active {
      values = ["active", "flagged", "pending_closure", "closed"]
    }
  
    int flag_count? filters=min:0
    timestamp last_flagged_at?
    timestamp closed_at?
  
    // Text field for the user to share information about themselves.
    text about_me? filters=trim

    // A host's social media pages, shown on their feud pages: {instagram,
    // tiktok, x, youtube, facebook, snapchat, website}, each a full URL or "".
    // Written via user/clean_social_links.
    json social_links?

    json total_revenue_by_currency?
    text google_sub? filters=trim
    text provider_consumer_id? filters=trim
    text provider_payout_destination_id? filters=trim
    enum provider_payout_method? {
      values = ["payment_account_id", "sepa"]
    }
  
    enum provider_payout_status? {
      values = ["not_set", "pending", "ready", "error"]
    }
  
    timestamp provider_payout_ready_at?
    text provider_last_error? filters=trim
    int pending_closure_requested_by_admin_id?
    timestamp pending_closure_requested_at?
    text pending_closure_reason? filters=trim
  
    // Stable host referral code (uppercase). Not the username, since usernames can change.
    text referral_code? filters=trim
  
    // Host whose referral code was entered at signup. The referrer earns 5% of
    // the boost revenue from this user's first feud, taken from Feud's share.
    int referred_by_user_id? {
      table = "user"
    }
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
    {type: "btree", field: [{name: "referral_code", op: "asc"}]}
    {
      type : "btree"
      field: [{name: "referred_by_user_id", op: "asc"}]
    }
  ]

  guid = "gO6otNjhwZb_mH35rg6SDA-HEoQ"
}