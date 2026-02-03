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
  
    var $total_revenue_eur {
      value = 0
    }
  
    var $total_revenue_gbp {
      value = 0
    }
  
    var $total_revenue_cad {
      value = 0
    }
  
    var $total_revenue_aud {
      value = 0
    }
  
    var $total_revenue_jpy {
      value = 0
    }
  
    var $total_revenue_cny {
      value = 0
    }
  
    var $total_players {
      value = 0
    }
  
    foreach ($user_feuds.items ?? []) {
      each as $feud {
        var $feud_revenue_amount {
          value = $feud.revenue_amount
            |first_notnull:$feud.revenue_usd
            |first_notnull:0
        }
      
        function.run "payment/normalize_currency" {
          input = {currency: $feud.revenue_currency}
        } as $revenue_currency_info
      
        conditional {
          if ($revenue_currency_info.currency == "usd") {
            var.update $total_revenue_usd {
              value = $total_revenue_usd + $feud_revenue_amount
            }
          }
        }
      
        conditional {
          if ($revenue_currency_info.currency == "eur") {
            var.update $total_revenue_eur {
              value = $total_revenue_eur + $feud_revenue_amount
            }
          }
        }
      
        conditional {
          if ($revenue_currency_info.currency == "gbp") {
            var.update $total_revenue_gbp {
              value = $total_revenue_gbp + $feud_revenue_amount
            }
          }
        }
      
        conditional {
          if ($revenue_currency_info.currency == "cad") {
            var.update $total_revenue_cad {
              value = $total_revenue_cad + $feud_revenue_amount
            }
          }
        }
      
        conditional {
          if ($revenue_currency_info.currency == "aud") {
            var.update $total_revenue_aud {
              value = $total_revenue_aud + $feud_revenue_amount
            }
          }
        }
      
        conditional {
          if ($revenue_currency_info.currency == "jpy") {
            var.update $total_revenue_jpy {
              value = $total_revenue_jpy + $feud_revenue_amount
            }
          }
        }
      
        conditional {
          if ($revenue_currency_info.currency == "cny") {
            var.update $total_revenue_cny {
              value = $total_revenue_cny + $feud_revenue_amount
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
    var $total_revenue_by_currency {
      value = {
        usd: $total_revenue_usd
        eur: $total_revenue_eur
        gbp: $total_revenue_gbp
        cad: $total_revenue_cad
        aud: $total_revenue_aud
        jpy: $total_revenue_jpy
        cny: $total_revenue_cny
      }
    }
  
    db.edit user {
      field_name = "id"
      field_value = $auth.id
      data = {
        total_feuds              : $total_feuds
        total_revenue_usd        : $total_revenue_usd
        total_revenue_by_currency: $total_revenue_by_currency
        total_players            : $total_players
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
    |set:"total_revenue_by_currency":$total_revenue_by_currency
    |set:"total_players":$total_players
}