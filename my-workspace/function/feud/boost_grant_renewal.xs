//  Top a player's free Boosts back up on a 72-hour cadence, anchored to the
//  last free grant they received for each boost_key (not a global reset day).
// 
//  This function only renews — it never performs the initial grant. A
//  boost_key with no prior "welcome_grant" or "free_renewal" ledger row is
//  skipped, since day 0 is functions/feud/41_boost_grant_welcome.xs's job.
// 
//  When it is due, the credit only makes up the shortfall to the target —
//  someone sitting at 1 gets +1, not a flat +2 — so a renewal can never push a
//  balance past the target. A boost already at or above the target gets no
//  credit, only a delta-0 "free_renewal" row that restarts its clock, so the
//  next top-up is a full 72 hours away rather than the next time this runs.
function "feud/boost_grant_renewal" {
  input {
    int feud_id
    int feud_player_id
  
    // Balance level a renewal tops the wallet back up to.
    int target_balance?=2
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    var $renewed {
      value = []
    }
  
    // Renewal only continues for as long as the feud is still active — once a
    // feud completes or is cancelled, stop granting more (nothing already
    // granted is revoked).
    conditional {
      if ($feud != null && $feud.status == "active") {
        db.get game_library {
          field_name = "id"
          field_value = $feud.game_id
        } as $game
      
        // Nullable bool: a null column would poison the whole expression to
        // null rather than false.
        var $boost_enabled {
          value = ($game.boost_enabled|first_notnull:false) == true
        }
      
        conditional {
          if ($boost_enabled) {
            db.query boost_type {
              where = $db.boost_type.game_id == $feud.game_id && $db.boost_type.enabled == true
              sort = {boost_type.sort_order: "asc"}
              return = {type: "list"}
            } as $catalogue
          
            var $target {
              value = $input.target_balance|first_notnull:2
            }
          
            // Anything granted at or before this instant is due for renewal.
            var $neg_window {
              value = 0 - (72 * 3600)
            }
          
            var $cutoff_ts {
              value = "now"
                |to_timestamp
                |add_secs_to_timestamp:$neg_window
            }
          
            foreach ($catalogue) {
              each as $boost {
                // Last time this boost_key received a free grant (welcome or
                // renewal), or was first picked: a boost picked from "Browse
                // more boosts" gets its first free 2 72 hours after the pick.
                db.query feud_boost_ledger {
                  where = $db.feud_boost_ledger.feud_player_id == $input.feud_player_id && $db.feud_boost_ledger.boost_key == $boost.boost_key && ($db.feud_boost_ledger.reason == "welcome_grant" || $db.feud_boost_ledger.reason == "free_renewal" || $db.feud_boost_ledger.reason == "loadout_pick")
                  sort = {feud_boost_ledger.created_at: "desc"}
                  return = {type: "single"}
                } as $last_grant
              
                conditional {
                  if ($last_grant != null && $last_grant.created_at <= $cutoff_ts) {
                    function.run "payment/boost_get_wallet" {
                      input = {
                        feud_id       : $input.feud_id
                        feud_player_id: $input.feud_player_id
                        boost_key     : $boost.boost_key
                      }
                    } as $wallet
                  
                    var $current_balance {
                      value = $wallet.balance|first_notnull:0
                    }
                  
                    // Only the shortfall to the target, so this can never
                    // push a balance past it.
                    var $top_up_qty {
                      value = $target - $current_balance
                    }
                  
                    conditional {
                      if ($top_up_qty > 0) {
                        function.run "payment/boost_credit" {
                          input = {
                            feud_id       : $input.feud_id
                            feud_player_id: $input.feud_player_id
                            boost_key     : $boost.boost_key
                            quantity      : $top_up_qty
                            reason        : "free_renewal"
                            note          : "Free Boosts renewed on 72-hour cadence"
                          }
                        } as $credited
                      
                        array.push $renewed {
                          value = {boost_key: $boost.boost_key, balance: $credited.balance}
                        }
                      }
                    
                      else {
                        // Already full when the 72 hours came round: nothing
                        // to credit, but the clock must still restart. Left
                        // on the old grant, it stays "due" forever, and every
                        // boost the player spends afterwards is refilled the
                        // next time this runs (each balance refresh, each cron
                        // sweep), so their balance never goes down.
                        db.add feud_boost_ledger {
                          data = {
                            feud_id       : $input.feud_id
                            feud_player_id: $input.feud_player_id
                            boost_key     : $boost.boost_key
                            delta         : 0
                            reason        : "free_renewal"
                            note          : "Already full at renewal; 72-hour clock restarted"
                            balance_after : $current_balance
                          }
                        } as $_clock_restart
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
  }

  response = {renewed: $renewed}
  guid = "teUgtPr84gcx35BB1n69ZRAOqO4"
}