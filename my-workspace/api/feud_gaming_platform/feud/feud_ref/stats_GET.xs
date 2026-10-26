// Lightweight per-feud analytics: players, attempts, impressions, and the
// host's share of boost revenue. Only the host dashboard calls this.
// host_revenue_cents stays for frontends deployed before revenue_cents existed
query "feud/{feud_ref}/stats" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id to fetch stats for
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    db.query feud_player {
      where = $db.feud_player.feud_id == $feud.id
      return = {type: "count"}
    } as $players_count
  
    db.query feud_attempt {
      where = $db.feud_attempt.feud_id == $feud.id
      return = {type: "count"}
    } as $attempts_count
  
    // Revenue is private to the feud's host; everyone else sees 0
    var $host_revenue_cents {
      value = 0
    }
  
    conditional {
      if ($auth.id == $feud.user_id) {
        db.query feud_boost_purchase {
          where = $db.feud_boost_purchase.feud_id == $feud.id && $db.feud_boost_purchase.status == "paid"
          return = {type: "list"}
        } as $pack_rows
      
        db.query feud_boost_combo_purchase {
          where = $db.feud_boost_combo_purchase.feud_id == $feud.id && $db.feud_boost_combo_purchase.status == "paid"
          return = {type: "list"}
        } as $combo_rows
      
        // Passes granted for free by the Feud team (provider "comp") are not sales.
        db.query feud_boost_unlimited_purchase {
          where = $db.feud_boost_unlimited_purchase.feud_id == $feud.id && $db.feud_boost_unlimited_purchase.status == "paid" && $db.feud_boost_unlimited_purchase.provider != "comp"
          return = {type: "list"}
        } as $pass_rows
      
        var $boost_rows {
          value = $pack_rows
            |merge:$combo_rows
            |merge:$pass_rows
        }
      
        // Gross paid boost sales in USD cents (refunded rows are excluded by status)
        var $boost_cents {
          value = 0
        }
      
        foreach ($boost_rows) {
          each as $b {
            var $row_currency {
              value = $b.currency|first_notnull:"usd"|to_lower
            }
          
            conditional {
              if ($row_currency == "usd") {
                var.update $boost_cents {
                  value = $boost_cents + ($b.total_amount_cents|first_notnull:0)
                }
              }
            }
          }
        }
      
        // Host keeps 60% of boost sales, rounded down to the cent
        var.update $host_revenue_cents {
          value = ($boost_cents * 60 / 100)|floor
        }
      }
    }
  
    // Once payouts run on the live key, show what was actually recorded
    // (60% of net after Stripe's fee, in the settlement currency). Until
    // then, keep showing the gross estimate above.
    var $revenue_basis {
      value = "estimate"
    }
  
    var $revenue_cents {
      value = $host_revenue_cents
    }
  
    var $revenue_currency {
      value = "usd"
    }
  
    var $revenue_paid_cents {
      value = 0
    }
  
    var $payout_key {
      value = ($env.PAYOUT_PROVIDER_API_KEY|first_notnull:"")|trim
    }
  
    conditional {
      if ($auth.id == $feud.user_id && ($payout_key|starts_with:"sk_live_")) {
        function.run "payout/earnings_summary" {
          input = {
            feud_id          : $feud.id
            recipient_user_id: $auth.id
            role             : "host"
          }
        } as $host_earnings
      
        var.update $revenue_basis {
          value = "earnings"
        }
      
        var.update $revenue_cents {
          value = $host_earnings.total_cents
        }
      
        var.update $revenue_currency {
          value = $host_earnings.currency
        }
      
        var.update $revenue_paid_cents {
          value = $host_earnings.paid_cents
        }
      }
    }
  }

  response = {
    feud_id           : $feud.id
    status            : $feud.status
    players_count     : $players_count
    attempts_count    : $attempts_count
    impressions_count : $feud.impressions_count|first_notnull:0
    host_revenue_cents: $host_revenue_cents
    revenue_cents     : $revenue_cents
    revenue_currency  : $revenue_currency
    revenue_paid_cents: $revenue_paid_cents
    revenue_basis     : $revenue_basis
  }

  guid = "jYN21utCmbb_9xbsQi0z4s3cUfM"
}