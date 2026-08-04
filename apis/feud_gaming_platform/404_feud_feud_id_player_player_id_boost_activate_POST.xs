// Spend one Boost. Called when the player taps the star button in-game.
//
// The boost is debited HERE, on the server, before the game is told to do
// anything. The client cannot grant itself a boost, cannot replay one, and
// cannot choose how long the effect lasts — duration comes from the server.
query "feud/{feud_id}/player/{player_id}/boost/activate" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token filters=trim|min:1

    // One-time game-start nonce for the run in progress. Also the key used to
    // enforce one boost per attempt.
    text attempt_nonce? filters=trim

    // Which game the boost is being spent in, e.g. "road-hopper"
    text game_slug? filters=trim
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "boost_activate:" ~ ($input.player_id|to_text)
        max_requests  : 30
        window_seconds: 300
      }
    } as $_rl

    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player

    precondition ($player != null && $player.feud_id == $input.feud_id && ($player.session_token|first_notnull:"") != "" && $player.session_token == $input.player_token) {
      error_type = "unauthorized"
      error = "Invalid or missing player session token"
    }

    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud

    precondition ($feud != null && $feud.status == "active") {
      error_type = "inputerror"
      error = "This feud is not live"
    }

    var $now_ms {
      value = "now"|to_ms
    }

    var $end_ms {
      value = $feud.end_time|to_ms
    }

    precondition ($end_ms == null || $now_ms <= $end_ms) {
      error_type = "inputerror"
      error = "This feud has ended"
    }

    // Boosts are per game. A game whose JS doesn't implement the effect must
    // never be able to consume one, or the player pays for nothing.
    db.get game_library {
      field_name = "id"
      field_value = $feud.game_id
    } as $game

    precondition ($game != null && $game.boost_enabled == true) {
      error_type = "inputerror"
      error = "This game does not support Boost"
    }

    // Balance lives on the player record, read back from the row we already
    // loaded to authenticate the session token.
    var $balance {
      value = $player.boosts_available|first_notnull:0
    }

    precondition ($balance > 0) {
      error_type = "inputerror"
      error = "No boosts available"
    }

    // One Boost per attempt. A player may hold several, but only one can be
    // spent in a single run.
    //
    // Keyed on the run's one-time nonce, which is reissued for every attempt
    // including replays — so this blocks a second boost in the same run without
    // ever locking a player out of their next one. When no nonce is present we
    // fall back to "is there a boost already spent but not yet attached to a
    // submitted run", which is the same question asked a coarser way.
    var $already_used_this_attempt {
      value = 0
    }

    conditional {
      if (($input.attempt_nonce|first_notnull:"") != "") {
        db.query feud_boost_activation {
          where = $db.feud_boost_activation.feud_id == $input.feud_id && $db.feud_boost_activation.feud_player_id == $input.player_id && $db.feud_boost_activation.attempt_nonce == $input.attempt_nonce
          return = {type: "count"}
        } as $nonce_activations

        var.update $already_used_this_attempt {
          value = $nonce_activations
        }
      }

      else {
        db.query feud_boost_activation {
          where = $db.feud_boost_activation.feud_id == $input.feud_id && $db.feud_boost_activation.feud_player_id == $input.player_id && ($db.feud_boost_activation.attempt_id == null || $db.feud_boost_activation.attempt_id == 0)
          return = {type: "count"}
        } as $open_activations

        var.update $already_used_this_attempt {
          value = $open_activations
        }
      }
    }

    precondition ($already_used_this_attempt == 0) {
      error_type = "inputerror"
      error = "Only one Boost can be used per attempt"
    }

    // Per-game effect length, falling back to the platform default.
    //
    // Resolved in steps rather than a first_notnull chain: an environment
    // variable that isn't set comes back as an empty string, not null, so the
    // chain would happily hand "" to to_int and produce 0 — which then fails
    // the min:1 filter on feud_boost_activation.duration_ms. Anything below 1
    // is treated as "not configured".
    var $duration_ms {
      value = $game.boost_duration_ms|first_notnull:0|to_int
    }

    conditional {
      if ($duration_ms < 1) {
        var.update $duration_ms {
          value = $env.BOOST_DURATION_MS|first_notnull:0|to_int
        }
      }
    }

    conditional {
      if ($duration_ms < 1) {
        var.update $duration_ms {
          value = 5000
        }
      }
    }

    var $duration_secs {
      value = $duration_ms / 1000
    }

    var $expires_at {
      value = "now"|to_timestamp|add_secs_to_timestamp:$duration_secs
    }

    db.add feud_boost_activation {
      data = {
        feud_id       : $input.feud_id
        feud_player_id: $input.player_id
        attempt_nonce : $input.attempt_nonce
        game_slug     : $input.game_slug
        duration_ms   : $duration_ms
        activated_at  : "now"|to_timestamp
        expires_at    : $expires_at
      }
    } as $activation

    var $new_balance {
      value = $balance - 1
    }

    db.edit feud_player {
      field_name = "id"
      field_value = $input.player_id
      data = {
        boosts_available: $new_balance
      }
    } as $updated_player

    db.add feud_boost_ledger {
      data = {
        feud_id       : $input.feud_id
        feud_player_id: $input.player_id
        delta         : 0 - 1
        reason        : "activation"
        activation_id : $activation.id
        balance_after : $new_balance
      }
    } as $_ledger
  }

  response = {
    activation_id     : $activation.id
    duration_ms       : $duration_ms
    expires_at        : $expires_at
    balance_remaining : $new_balance
  }
  guid = "KMVYWc6W1HJcwYbKHDUe9AW_AI4"
}
