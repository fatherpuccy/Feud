// How many Boosts this player currently holds for this feud.
// POST rather than GET so the session token stays out of URLs and access logs.
query "feud/{feud_id}/player/{player_id}/boost/balance" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token filters=trim|min:1
  }

  stack {
    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player

    precondition ($player != null && $player.feud_id == $input.feud_id && ($player.session_token|first_notnull:"") != "" && $player.session_token == $input.player_token) {
      error_type = "unauthorized"
      error = "Invalid or missing player session token"
    }

    // Unset environment variables come back as empty strings rather than null,
    // and ""|to_int is 0, so each value gets an explicit floor instead of a
    // first_notnull chain.
    var $unit_amount {
      value = $env.BOOST_PRICE_CENTS|first_notnull:0|to_int
    }

    conditional {
      if ($unit_amount < 1) {
        var.update $unit_amount {
          value = 300
        }
      }
    }

    var $currency {
      value = ($env.BOOST_CURRENCY|first_notnull:"")|to_text|to_lower
    }

    conditional {
      if ($currency == "") {
        var.update $currency {
          value = "usd"
        }
      }
    }

    var $duration_ms {
      value = $env.BOOST_DURATION_MS|first_notnull:0|to_int
    }

    conditional {
      if ($duration_ms < 1) {
        var.update $duration_ms {
          value = 5000
        }
      }
    }
  }

  response = {
    balance          : $player.boosts_available|first_notnull:0
    unit_amount_cents: $unit_amount
    currency         : $currency
    duration_ms      : $duration_ms
  }
  guid = "NxFzeFd89ZKvta2CyPCOoehsxjc"
}
