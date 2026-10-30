//  Give a newly registered player two free Boosts of each of the game's two
//  free defaults (boost_type.free_default).
// 
//  Called once from each registration path. It is deliberately silent when the
//  game has no Boosts or has them switched off, so it is safe to call for every
//  registration regardless of which game the feud runs.
function "feud/boost_grant_welcome" {
  input {
    int feud_id
    int feud_player_id
  
    // How many of each Boost to hand out.
    int quantity?=2
  }

  stack {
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
            // Only the game's two free defaults. Every other boost is picked
            // from "Browse more boosts" and gets its free 2 72 hours after it
            // is first picked (see the boost/loadout endpoint).
            function.run "feud/boost_loadout_resolve" {
              input = {
                feud_id       : $input.feud_id
                feud_player_id: 0
              }
            } as $resolved

            foreach ($resolved.defaults) {
              each as $boost_key {
                function.run "payment/boost_credit" {
                  input = {
                    feud_id       : $input.feud_id
                    feud_player_id: $input.feud_player_id
                    boost_key     : $boost_key
                    reason        : "welcome_grant"
                    note          : "Free Boosts granted on registration"
                    quantity      : $input.quantity|first_notnull:2
                  }
                } as $credited

                array.push $granted {
                  value = {boost_key: $boost_key, balance: $credited.balance}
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