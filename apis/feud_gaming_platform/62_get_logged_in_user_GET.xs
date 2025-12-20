// Retrieves the profile of the currently logged-in user.
query get_logged_in_user verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
  }

  stack {
    // Get the user profile from the database using the authenticated user's ID.
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $user_profile
  }

  response = $user_profile
}