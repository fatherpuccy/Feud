// Get the user record belonging to the authentication token
query "auth/me" verb=GET {
  api_group = "Authentication"
  auth = "user"

  input {
  }

  stack {
    db.get user {
      field_name = "id"
      field_value = $auth.id
      output = [
        "id"
        "created_at"
        "username"
        "email"
        "first_name"
        "last_name"
        "phone"
        "country_of_residence"
        "address_line1"
        "address_line2"
        "city"
        "state_region"
        "postal_code"
        "profile_picture"
        "provider_payout_status"
        "provider_consumer_id"
        "provider_payout_destination_id"
        "total_feuds"
        "total_players"
        "about_me"
        "social_links"
        "total_revenue_by_currency"
      ]
    } as $user
  
    // Always compute live feud count so the Profile page never short-circuits
    db.query feud {
      where = $db.feud.user_id == $auth.id
      return = {type: "count"}
    } as $total_feuds
  
    // Accounts created before referral codes existed get one on first load
    function.run "user/ensure_referral_code" {
      input = {user_id: $auth.id}
    } as $referral_code
  }

  response = $user
    |set:"total_feuds":$total_feuds
    |set:"referral_code":$referral_code
  guid = "GVUHQ3ZiWbrVJBoARWtZ0cQ6qe8"
}