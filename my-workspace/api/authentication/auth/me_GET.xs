// Get the restaurant record belonging to the authentication token
query "auth/me" verb=GET {
  api_group = "Authentication"
  auth = "restaurant"

  input {
  }

  stack {
    // Get the restaurant record based on the auth ID
    db.get restaurant {
      field_name = "id"
      field_value = $auth.id
      output = [
        "id"
        "created_at"
        "name"
        "email"
        "phone"
        "cuisine_type"
        "description"
        "stripe_account_id"
      ]
    } as $restaurant
  }

  response = $restaurant
  tags = ["xano:quick-start"]
  guid = "R_7_R-8SS4-WfM3GS4ieMO0_vls"
}