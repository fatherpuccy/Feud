// Top a player's free Boosts back up on a 7-day cadence, anchored to the last
// free grant they received for each boost_key (not a global reset day).
//
// This function only renews — it never performs the initial grant. A
// boost_key with no prior "welcome_grant" or "free_renewal" ledger row is
// skipped, since day 0 is functions/feud/41_boost_grant_welcome.xs's job.
//
// Renewal for a boost_key is skipped (not queued) while its wallet balance is
// still >= 2, so a player who hasn't spent their existing free Boosts doesn't
// stack extra ones — they simply pick up on a later cycle once they've spent
// some down.
function "feud/boost_grant_renewal" {
  input {
    int feud_id
    int feud_player_id

    // How many of each Boost a renewal tops the wallet back up with.
    int quantity?=2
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
          if ($boost_enabled == true) {
            db.query boost_type {
              where = $db.boost_type.game_id == $feud.game_id && $db.boost_type.enabled == true
              sort = {boost_type.sort_order: "asc"}
              return = {type: "list"}
            } as $catalogue

            // Anything granted at or before this instant is due for renewal.
            var $neg_window {
              value = 0 - (7 * 24 * 3600)
            }

            var $cutoff_ts {
              value = "now"
                |to_timestamp
                |add_secs_to_timestamp:$neg_window
            }

            foreach ($catalogue) {
              each as $boost {
                // Last time this boost_key received a free grant (welcome or renewal).
                db.query feud_boost_ledger {
                  where = $db.feud_boost_ledger.feud_player_id == $input.feud_player_id && $db.feud_boost_ledger.boost_key == $boost.boost_key && ($db.feud_boost_ledger.reason == "welcome_grant" || $db.feud_boost_ledger.reason == "free_renewal")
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

                    conditional {
                      if (($wallet.balance|first_notnull:0) < 2) {
                        function.run "payment/boost_credit" {
                          input = {
                            feud_id       : $input.feud_id
                            feud_player_id: $input.feud_player_id
                            boost_key     : $boost.boost_key
                            quantity      : $input.quantity|first_notnull:2
                            reason        : "free_renewal"
                            note          : "Free Boosts renewed on 7-day cadence"
                          }
                        } as $credited

                        array.push $renewed {
                          value = {
                            boost_key: $boost.boost_key
                            balance  : $credited.balance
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

  response = {
    renewed: $renewed
  }
  guid = "teUgtPr84gcx35BB1n69ZRAOqO4"
}
