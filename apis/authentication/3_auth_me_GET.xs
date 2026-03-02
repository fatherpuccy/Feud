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
        "centrobill_payout_status"
        "centrobill_consumer_id"
        "centrobill_payment_account_id"
        "total_feuds"
        "total_players"
        "about_me"
        "total_revenue_by_currency"
      ]
    } as $user
  }

  response = $user
}