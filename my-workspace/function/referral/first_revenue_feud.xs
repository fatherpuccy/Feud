// The referred host's "first feud" for the 5% referral reward: whichever of
// their feuds made the first paid boost sale. Once a sale lands it stays the
// first feud even if that feud is cancelled or the sale is later refunded,
// so refunded rows still count here (they keep their paid_at).
// Returns the feud id, or null if none of their feuds has made a sale yet.
function "referral/first_revenue_feud" {
  input {
    int user_id
  }

  stack {
    db.query feud {
      where = $db.feud.user_id == $input.user_id
      return = {type: "list"}
    } as $feuds
  
    var $first_feud_id {
      value = null
    }
  
    var $first_paid_at {
      value = null
    }
  
    foreach ($feuds) {
      each as $f {
        db.query feud_boost_purchase {
          where = $db.feud_boost_purchase.feud_id == $f.id && ($db.feud_boost_purchase.status == "paid" || $db.feud_boost_purchase.status == "refunded")
          sort = {feud_boost_purchase.paid_at: "asc"}
          return = {type: "single"}
        } as $pack
      
        db.query feud_boost_combo_purchase {
          where = $db.feud_boost_combo_purchase.feud_id == $f.id && ($db.feud_boost_combo_purchase.status == "paid" || $db.feud_boost_combo_purchase.status == "refunded")
          sort = {feud_boost_combo_purchase.paid_at: "asc"}
          return = {type: "single"}
        } as $combo
      
        // A pass granted for free by the Feud team (provider "comp") is not a
        // sale and must never make a feud the first revenue feud.
        db.query feud_boost_unlimited_purchase {
          where = $db.feud_boost_unlimited_purchase.feud_id == $f.id && $db.feud_boost_unlimited_purchase.provider != "comp" && ($db.feud_boost_unlimited_purchase.status == "paid" || $db.feud_boost_unlimited_purchase.status == "refunded")
          sort = {feud_boost_unlimited_purchase.paid_at: "asc"}
          return = {type: "single"}
        } as $pass
      
        var $candidates {
          value = []
            |push:$pack
            |push:$combo
            |push:$pass
        }

        // A boost use paid from the prepaid balance is a sale in this feud
        // too: its earliest paid slice (docs/boost_balance_spec.md 3.7).
        db.query boost_balance_spend {
          where = $db.boost_balance_spend.feud_id == $f.id
          sort = {boost_balance_spend.created_at: "asc"}
          return = {type: "single"}
        } as $first_use
      
        conditional {
          if ($first_use != null) {
            var $use_at {
              value = $first_use.created_at|first_notnull:0
            }
          
            conditional {
              if ($use_at > 0 && ($first_paid_at == null || $use_at < $first_paid_at)) {
                var.update $first_paid_at {
                  value = $use_at
                }
              
                var.update $first_feud_id {
                  value = $f.id
                }
              }
            }
          }
        }
      
        foreach ($candidates) {
          each as $row {
            // A table with no sale for this feud gives null; reading a field of
            // null throws, so check it first in its own conditional
            conditional {
              if ($row != null) {
                var $row_paid_at {
                  value = $row.paid_at|first_notnull:0
                }
              
                conditional {
                  if ($row_paid_at > 0 && ($first_paid_at == null || $row_paid_at < $first_paid_at)) {
                    var.update $first_paid_at {
                      value = $row_paid_at
                    }
                  
                    var.update $first_feud_id {
                      value = $f.id
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  response = $first_feud_id
  guid = "XpPuqYBfP5AHSceMhErNjpw19Us"
}