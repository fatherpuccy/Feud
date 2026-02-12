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
          value = 0
        }
      
        // Guard against legacy rows that may hold non-numeric values.
        try_catch {
          try {
            var.update $feud_revenue_amount {
              value = ($feud.revenue_amount|first_notnull:0)|to_decimal
            }
          }
        
          catch {
            var.update $feud_revenue_amount {
              value = 0
            }
          }
        }
      
        // Normalize common legacy upper-case values and fallback unknown values to USD.
        var $revenue_currency {
          value = $feud.revenue_currency|first_notnull:"usd"|trim
        }
      
        conditional {
          if ($revenue_currency == "USD") {
            var.update $revenue_currency {
              value = "usd"
            }
          }
        }
      
        conditional {
          if ($revenue_currency == "EUR") {
            var.update $revenue_currency {
              value = "eur"
            }
          }
        }
      
        conditional {
          if ($revenue_currency == "GBP") {
            var.update $revenue_currency {
              value = "gbp"
            }
          }
        }
      
        conditional {
          if ($revenue_currency == "CAD") {
            var.update $revenue_currency {
              value = "cad"
            }
          }
        }
      
        conditional {
          if ($revenue_currency == "AUD") {
            var.update $revenue_currency {
              value = "aud"
            }
          }
        }
      
        conditional {
          if ($revenue_currency == "JPY") {
            var.update $revenue_currency {
              value = "jpy"
            }
          }
        }
      
        conditional {
          if ($revenue_currency == "CNY") {
            var.update $revenue_currency {
              value = "cny"
            }
          }
        }
      
        conditional {
          if ($revenue_currency != "usd" && $revenue_currency != "eur" && $revenue_currency != "gbp" && $revenue_currency != "cad" && $revenue_currency != "aud" && $revenue_currency != "jpy" && $revenue_currency != "cny") {
            var.update $revenue_currency {
              value = "usd"
            }
          }
        }
      
        conditional {
          if ($revenue_currency == "eur") {
            var.update $total_revenue_eur {
              value = $total_revenue_eur + $feud_revenue_amount
            }
          }
        }
      
        conditional {
          if ($revenue_currency == "gbp") {
            var.update $total_revenue_gbp {
              value = $total_revenue_gbp + $feud_revenue_amount
            }
          }
        }
      
        conditional {
          if ($revenue_currency == "cad") {
            var.update $total_revenue_cad {
              value = $total_revenue_cad + $feud_revenue_amount
            }
          }
        }
      
        conditional {
          if ($revenue_currency == "aud") {
            var.update $total_revenue_aud {
              value = $total_revenue_aud + $feud_revenue_amount
            }
          }
        }
      
        conditional {
          if ($revenue_currency == "jpy") {
            var.update $total_revenue_jpy {
              value = $total_revenue_jpy + $feud_revenue_amount
            }
          }
        }
      
        conditional {
          if ($revenue_currency == "cny") {
            var.update $total_revenue_cny {
              value = $total_revenue_cny + $feud_revenue_amount
            }
          }
        }
      
        // Use live registered-player count so totals remain accurate even if feud.players_count was stale.
        db.query feud_player {
          where = $db.feud_player.feud_id == $feud.id
          return = {type: "count"}
        } as $feud_players_count
      
        conditional {
          if (($feud.players_count|first_notnull:0) != $feud_players_count) {
            db.edit feud {
              field_name = "id"
              field_value = $feud.id
              data = {
                players_count: $feud_players_count
              }
            } as $synced_feud
          }
        }
      
        conditional {
          if ($feud_players_count > 0) {
            var.update $total_players {
              value = $total_players + $feud_players_count
            }
          }
        }
      }
    }
  
    // Persist totals (profile_picture remains untouched because we only write totals fields)
    var $total_revenue_by_currency {
      value = {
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
    |set:"total_revenue_by_currency":$total_revenue_by_currency
    |set:"total_players":$total_players
}
