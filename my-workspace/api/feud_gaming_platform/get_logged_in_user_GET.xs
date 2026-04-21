// Retrieves the profile of the currently logged-in user.
// Revenue and player totals are precomputed on the user record and updated by finalize_game_prizes.
// This endpoint now makes exactly 2 DB calls instead of 2+2N (N = number of feuds).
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
  
    // Count all feuds created by this user
    db.query feud {
      where = $db.feud.user_id == $auth.id
      return = {type: "count"}
    } as $total_feuds
  }

  response = $user_profile
    |set:"total_feuds":$total_feuds
    |set:"total_revenue_by_currency":($user_profile.total_revenue_by_currency|first_notnull:{})
    |set:"total_players":($user_profile.total_players|first_notnull:0)
  guid = "v2dpBO1lyzVm_njFhePmXjAnDFA"
}