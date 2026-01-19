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
  
    // Count all feuds created by this user
    db.query feud {
      where = $db.feud.user_id == $auth.id
      return = {type: "count"}
    } as $total_feuds
  
    // Sum revenue across all of the user's feuds (net revenue stored on the user record).
    db.query feud {
      where = $db.feud.user_id == $auth.id
      return = {type: "list", paging: {page: 1, per_page: 1000}}
    } as $user_feuds
  
    var $total_revenue_usd {
      value = 0
    }
  
    var $total_players {
      value = 0
    }
  
    foreach ($user_feuds.items ?? []) {
      each as $feud {
        conditional {
          if ($feud.revenue_usd != null) {
            var.update $total_revenue_usd {
              value = $total_revenue_usd + $feud.revenue_usd
            }
          }
        }
      
        conditional {
          if ($feud.players_count != null) {
            var.update $total_players {
              value = $total_players + $feud.players_count
            }
          }
        }
      }
    }
  
    // Persist totals (profile_picture remains untouched because we only write totals fields)
    db.edit user {
      field_name = "id"
      field_value = $auth.id
      data = {
        total_feuds      : $total_feuds
        total_revenue_usd: $total_revenue_usd
        total_players    : $total_players
      }
    } as $updated_user
  
    // Reload the user to ensure attachment fields (profile_picture) are present
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $user_profile
  }

  response = $user_profile
    |set:"total_feuds":$total_feuds
    |set:"total_revenue_usd":$total_revenue_usd
    |set:"total_players":$total_players
}