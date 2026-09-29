// Hosts the logged-in host has referred, with the referrer's 5% of the boost
// sales on each referred host's first revenue feud (taken from Feud's share).
query host_referrals verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
  }

  stack {
    db.query user {
      where = $db.user.referred_by_user_id == $auth.id
      sort = {user.created_at: "desc"}
      return = {type: "list"}
    } as $referred_users
  
    var $items {
      value = []
    }
  
    var $total_earnings_cents {
      value = 0
    }
  
    // Real recorded earnings once payouts run on the live key; a gross
    // estimate (USD) before that
    var $earnings_mode {
      value = (($env.PAYOUT_PROVIDER_API_KEY|first_notnull:"")|trim)|starts_with:"sk_live_"
    }

    var $total_currency {
      value = $earnings_mode ? "cad" : "usd"
    }

    foreach ($referred_users) {
      each as $r {
        function.run "referral/first_revenue_feud" {
          input = {user_id: $r.id}
        } as $first_feud_id
      
        var $first_feud_title {
          value = null
        }
      
        var $first_feud_slug {
          value = null
        }
      
        var $earnings_cents {
          value = 0
        }

        var $paid_cents {
          value = 0
        }

        var $currency {
          value = $total_currency
        }

        var $payout_status {
          value = "incoming"
        }
      
        conditional {
          if ($first_feud_id != null) {
            db.get feud {
              field_name = "id"
              field_value = $first_feud_id
            } as $first_feud
          
            var.update $first_feud_title {
              value = $first_feud.title
            }
          
            var.update $first_feud_slug {
              value = $first_feud.slug
            }
          
            conditional {
              if ($earnings_mode) {
                // Recorded 5% of net, with what's already been transferred
                function.run "payout/earnings_summary" {
                  input = {feud_id: $first_feud_id, recipient_user_id: $auth.id, role: "referrer"}
                } as $referral_earnings

                var.update $earnings_cents {
                  value = $referral_earnings.total_cents
                }

                var.update $paid_cents {
                  value = $referral_earnings.paid_cents
                }

                var.update $currency {
                  value = $referral_earnings.currency
                }

                conditional {
                  if ($referral_earnings.incoming_cents == 0 && $referral_earnings.paid_cents > 0) {
                    var.update $payout_status {
                      value = "paid"
                    }
                  }
                }
              }

              else {
                function.run "feud/boost_sales_cents" {
                  input = {feud_id: $first_feud_id}
                } as $sales_cents

                // Estimate: 5% of the first feud's gross boost sales, rounded down to the cent
                var.update $earnings_cents {
                  value = ($sales_cents * 5 / 100)|floor
                }
              }
            }
          }
        }

        var.update $total_earnings_cents {
          value = $total_earnings_cents + $earnings_cents
        }

        array.push $items {
          value = {
            user_id         : $r.id
            username        : $r.username
            profile_picture : $r.profile_picture
            joined_at       : $r.created_at
            first_feud_id   : $first_feud_id
            first_feud_title: $first_feud_title
            first_feud_slug : $first_feud_slug
            earnings_cents  : $earnings_cents
            paid_cents      : $paid_cents
            currency        : $currency
            payout_status   : $payout_status
          }
        }
      }
    }
  }

  response = {
    items               : $items
    total_earnings_cents: $total_earnings_cents
    currency            : $total_currency
    basis               : $earnings_mode ? "earnings" : "estimate"
  }

  guid = "XNAXemNIzbJvfMxeBQIcJ672PdA"
}