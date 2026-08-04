// Fetch a player's wallet for one boost type, creating it on first touch.
//
// Every read and write of a boost balance goes through here, so callers never
// have to care whether the row exists yet. Balances start at 0.
//
// The insert races: two first-touch calls for the same (player, boost_key) can
// both find nothing and both try to add. The unique index on
// feud_boost_wallet is what settles that — the loser's insert fails, so the
// add is followed by a re-read rather than trusting what we just wrote.
function "payment/boost_get_wallet" {
  input {
    int feud_id
    int feud_player_id
    text boost_key filters=trim|min:1
  }

  stack {
    db.query feud_boost_wallet {
      where = $db.feud_boost_wallet.feud_player_id == $input.feud_player_id && $db.feud_boost_wallet.boost_key == $input.boost_key
      return = {type: "single"}
    } as $wallet

    conditional {
      if ($wallet == null) {
        var $lost_insert_race {
          value = false
        }

        try_catch {
          try {
            db.add feud_boost_wallet {
              data = {
                feud_id       : $input.feud_id
                feud_player_id: $input.feud_player_id
                boost_key     : $input.boost_key
                balance       : 0
                updated_at    : "now"|to_timestamp
              }
            } as $_created
          }

          catch {
            var.update $lost_insert_race {
              value = true
            }
          }
        }

        db.query feud_boost_wallet {
          where = $db.feud_boost_wallet.feud_player_id == $input.feud_player_id && $db.feud_boost_wallet.boost_key == $input.boost_key
          return = {type: "single"}
        } as $wallet_after_insert

        var.update $wallet {
          value = $wallet_after_insert
        }
      }
    }

    precondition ($wallet != null) {
      error_type = "notfound"
      error = "Could not open a boost wallet for this player"
    }
  }

  response = {
    id     : $wallet.id
    balance: $wallet.balance|first_notnull:0
  }
  guid = "ko5gtLqrG_1dZgw2spbNWsDfUpI"
}
