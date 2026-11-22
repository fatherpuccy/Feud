//   Top a player's free Boosts back up on a 72-hour cadence, anchored to the
//   last free grant they received for each boost_key (not a global reset day).
//  
//   This function only renews — it never performs the initial grant. A
//   boost_key with no prior "welcome_grant" or "free_renewal" ledger row is
//   skipped, since day 0 is functions/feud/41_boost_grant_welcome.xs's job.
//  
//   A boost is only topped up when it has run out: at 0 it goes to the target
//   (1 since 2026-11-21; it was 2). Any boosts left, free or bought, are kept
//   exactly as they are (a leftover 1 stays 1, a bought 5 stays 5) and only a delta-0 "free_renewal" row is written, to
//   restart the clock so the next check is a full 72 hours away rather than
//   the next time this runs.
// 
//   Each renewal is claimed first in boost_renewal_claim, whose unique index
//   stops two simultaneous callers (balance panel + cron) both applying it.
function "feud/boost_grant_renewal" {
  input {
    int feud_id
    int feud_player_id
  
    // Balance level a renewal tops the wallet back up to.
    int target_balance?=1
  }

  stack {
    // Retired 2026-11-22: free boosts were replaced by $5 of free Boost usage
    // per person every 72 hours (balance/free_grant_due). Nothing is refilled any more. Boosts
    // players already hold are kept and still used first.
    return {
      value = {retired: true}
    }
  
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
              value = $input.target_balance|first_notnull:1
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
                // more boosts" gets its first free one 72 hours after the pick.
                db.query feud_boost_ledger {
                  where = $db.feud_boost_ledger.feud_player_id == $input.feud_player_id && $db.feud_boost_ledger.boost_key == $boost.boost_key && ($db.feud_boost_ledger.reason == "welcome_grant" || $db.feud_boost_ledger.reason == "free_renewal" || $db.feud_boost_ledger.reason == "loadout_pick")
                  sort = {feud_boost_ledger.created_at: "desc"}
                  return = {type: "single"}
                } as $last_grant
              
                conditional {
                  if ($last_grant != null && $last_grant.created_at <= $cutoff_ts) {
                    // Claim this renewal before reading the wallet. The balance
                    // panel and the cron sweep can both get here at once; the
                    // unique index on (player, boost, clock row) lets exactly
                    // one of them through, so a renewal can't be applied twice.
                    var $claimed {
                      value = false
                    }
                  
                    try_catch {
                      try {
                        db.add boost_renewal_claim {
                          data = {
                            feud_player_id : $input.feud_player_id
                            boost_key      : $boost.boost_key
                            clock_ledger_id: $last_grant.id
                          }
                        } as $_claim
                      
                        var.update $claimed {
                          value = true
                        }
                      }
                    
                      catch {
                        // Another caller already renewed this boost for this
                        // 72-hour mark.
                      }
                    }
                  
                    conditional {
                      if ($claimed) {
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
                      
                        conditional {
                          if ($current_balance <= 0) {
                            function.run "payment/boost_credit" {
                              input = {
                                feud_id       : $input.feud_id
                                feud_player_id: $input.feud_player_id
                                boost_key     : $boost.boost_key
                                quantity      : $target
                                reason        : "free_renewal"
                                note          : "Free Boosts renewed on 72-hour cadence"
                              }
                            } as $credited
                          
                            array.push $renewed {
                              value = {boost_key: $boost.boost_key, balance: $credited.balance}
                            }
                          }
                        
                          else {
                            // Boosts left (free or bought): nothing is added,
                            // but the clock must still restart. Left on the old
                            // grant, it stays "due" forever, and the moment the
                            // player runs out they'd be refilled straight away.
                            db.add feud_boost_ledger {
                              data = {
                                feud_id       : $input.feud_id
                                feud_player_id: $input.feud_player_id
                                boost_key     : $boost.boost_key
                                delta         : 0
                                reason        : "free_renewal"
                                note          : "Boosts left at renewal; 72-hour clock restarted"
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
    }
  }

  response = {renewed: $renewed}
  guid = "teUgtPr84gcx35BB1n69ZRAOqO4"
}