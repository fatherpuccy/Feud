// Does this player hold a live Unlimited Boost Pass right now?
//
// The single place that answers that question. Everything that cares — the
// activate endpoint deciding whether to debit a wallet, the balance endpoint
// telling the panel what to render — goes through here, so "live" is defined
// once and the two can never disagree about it.
//
// Scoped by feud_player_id alone, like payment/boost_get_wallet: a
// feud_player row already belongs to exactly one feud, so adding feud_id to
// the where clause would narrow nothing while making the index less useful.
// feud_id is still taken as input for symmetry with its callers.
//
// Sorted by expires_at descending and read as a single row, so a player who
// stacked several passes is judged by the furthest-out one rather than by
// whichever the database happened to return first.
function "payment/boost_pass_status" {
  input {
    int feud_id?=0
    int feud_player_id
  }

  stack {
    var $now_ts {
      value = "now"|to_timestamp
    }

    // status is checked as well as the window: a refunded pass keeps its
    // timestamps (nothing rewrites history on a refund) and must stop
    // entitling the player the moment the money goes back.
    db.query feud_boost_unlimited_purchase {
      where = $db.feud_boost_unlimited_purchase.feud_player_id == $input.feud_player_id && $db.feud_boost_unlimited_purchase.status == "paid" && $db.feud_boost_unlimited_purchase.expires_at > $now_ts
      sort = {feud_boost_unlimited_purchase.expires_at: "desc"}
      return = {type: "single"}
    } as $pass

    var $active {
      value = $pass != null
    }

    var $expires_at {
      value = null
    }

    var $seconds_remaining {
      value = 0
    }

    var $pass_purchase_id {
      value = 0
    }

    conditional {
      if ($active == true) {
        var.update $expires_at {
          value = $pass.expires_at
        }

        var.update $pass_purchase_id {
          value = $pass.id
        }

        var $now_ms {
          value = "now"|to_ms
        }

        var $expires_ms {
          value = $pass.expires_at|to_ms
        }

        var $remaining_ms {
          value = $expires_ms - $now_ms
        }

        // The where clause already excluded a lapsed pass, but the two reads
        // of "now" are a few milliseconds apart, so this floors at 0 rather
        // than reporting a negative remainder on the boundary.
        conditional {
          if ($remaining_ms > 0) {
            var.update $seconds_remaining {
              value = ($remaining_ms / 1000)|to_int
            }
          }
        }
      }
    }
  }

  response = {
    active           : $active
    expires_at       : $expires_at
    seconds_remaining: $seconds_remaining
    purchase_id      : $pass_purchase_id
  }
  guid = "YbHgyKrYRJ4IVtGpkmOjoenRO-Q"
}
