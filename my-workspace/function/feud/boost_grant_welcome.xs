//   Give a newly registered player ONE free Boost of every boost the game
//   offers: its two free defaults (boost_type.free_default) and all the others.
//   The two amounts are separate inputs so they can differ again later.
// 
//   Every grant here is a "welcome_grant" ledger row, which is also what starts
//   each boost's 72-hour clock: feud/boost_grant_renewal tops every one of them
//   up to 1 three days later, the non-defaults included. (Was 2 of each
//   until 2026-11-21, when the owner cut it to 1.)
// 
//   Called once from each registration path. It is deliberately silent when the
//   game has no Boosts or has them switched off, so it is safe to call for every
//   registration regardless of which game the feud runs.
function "feud/boost_grant_welcome" {
  input {
    int feud_id
    int feud_player_id
  
    // How many of each default Boost to hand out.
    int quantity?=1
  
    // How many of each other Boost to hand out.
    int other_quantity?=1
  }

  stack {
    // Retired 2026-11-22: free boosts were replaced by $5 of free Boost usage
    // per person every 72 hours (balance/free_grant_due). No boosts are granted at registration any more. Boosts
    // players already hold are kept and still used first.
    return {
      value = {retired: true}
    }
  
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    var $granted {
      value = []
    }
  
    conditional {
      if ($feud != null) {
        db.get game_library {
          field_name = "id"
          field_value = $feud.game_id
        } as $game
      
        // Nullable bool: a null column would poison the whole expression to
        // null rather than false.
        var $boost_enabled {
          value = ($game.boost_enabled|first_notnull:false) == true
        }
      
        // A second call must never hand out a second round, so the grant is
        // keyed on the player already having a welcome row in the ledger.
        db.query feud_boost_ledger {
          where = $db.feud_boost_ledger.feud_player_id == $input.feud_player_id && $db.feud_boost_ledger.reason == "welcome_grant"
          return = {type: "count"}
        } as $already_granted
      
        conditional {
          if ($boost_enabled && $already_granted < 1) {
            function.run "feud/boost_loadout_resolve" {
              input = {feud_id: $input.feud_id, feud_player_id: 0}
            } as $resolved
          
            var $default_qty {
              value = $input.quantity|first_notnull:1
            }
          
            var $other_qty {
              value = $input.other_quantity|first_notnull:1
            }
          
            foreach ($resolved.catalogue) {
              each as $row {
                var $is_default {
                  value = false
                }
              
                foreach ($resolved.defaults) {
                  each as $default_key {
                    conditional {
                      if ($default_key == $row.boost_key) {
                        var.update $is_default {
                          value = true
                        }
                      }
                    }
                  }
                }
              
                var $qty {
                  value = $other_qty
                }
              
                conditional {
                  if ($is_default) {
                    var.update $qty {
                      value = $default_qty
                    }
                  }
                }
              
                conditional {
                  if ($qty > 0) {
                    function.run "payment/boost_credit" {
                      input = {
                        feud_id       : $input.feud_id
                        feud_player_id: $input.feud_player_id
                        boost_key     : $row.boost_key
                        reason        : "welcome_grant"
                        note          : "Free Boosts granted on registration"
                        quantity      : $qty
                      }
                    } as $credited
                  
                    array.push $granted {
                      value = {boost_key: $row.boost_key, balance: $credited.balance}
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

  response = {granted: $granted}
  guid = "bi_vIaiKLsXGLsGMWq4RVWZ12bk"
}