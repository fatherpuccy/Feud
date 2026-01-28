// Retrieves the currently authenticated user's profile details.
query "auth/me" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
  }

  stack {
    // Fetch the complete user record using $auth.id
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $user
  }

  response = $user
}