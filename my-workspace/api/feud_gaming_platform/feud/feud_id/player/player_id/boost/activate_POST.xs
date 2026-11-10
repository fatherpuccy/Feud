//  Spend one Boost. Called when the player taps a boost button in-game.
// 
//  The boost is debited HERE, on the server, before the game is told to do
//  anything. The client cannot grant itself a boost, cannot replay one, and
//  cannot choose how long the effect lasts — duration comes from the server.
// 
//  A player holding a live Unlimited Boost Pass skips the debit entirely, but
//  nothing else about this endpoint changes for them: the same per-attempt
//  rule, the same server-owned duration, the same activation row and the same
//  leaderboard star.
query "feud/{feud_id}/player/{player_id}/boost/activate" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token filters=trim|min:1
  
    // Which boost to spend, e.g. "skip". Matches boost_type.boost_key.
    text boost_key filters=trim|min:1
  
    // One-time game-start nonce for the run in progress. Also the key used to
    // enforce one boost per attempt.
    text attempt_nonce? filters=trim
  
    // Which game the boost is being spent in, e.g. "road-hopper"
    text game_slug? filters=trim

    // Keep-warm ping from the feud page during a run: returns at once and
    // spends nothing. An endpoint left idle for a minute or two takes about a
    // second longer to answer, and a boost tap is often the first request in
    // a while, so the page pings this every ~25s while a run is on.
    bool warm?
  }

  stack {
    conditional {
      if ($input.warm) {
        return {
          value = {warm: true}
        }
      }
    }

    // Platform kill switch, checked before anything else so a locked window
    // cannot debit a wallet no matter what the client sends.
    function.run "payment/boosts_available" {
      input = {feud_id: $input.feud_id}
    } as $boosts_open
  
    precondition ($boosts_open) {
      error_type = "inputerror"
      error = "Boosts are not available right now"
    }
  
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
  
    precondition ($game.boost_enabled|first_notnull:false) {
      error_type = "inputerror"
      error = "This game does not support Boost"
    }
  
    // A boost the game doesn't offer can never be spent, even if the player
    // somehow holds a balance for it.
    db.query boost_type {
      where = $db.boost_type.game_id == $feud.game_id && $db.boost_type.boost_key == $input.boost_key && $db.boost_type.enabled == true
      return = {type: "single"}
    } as $boost
  
    precondition ($boost != null) {
      error_type = "inputerror"
      error = "This boost is not available for this game"
    }
  
    // A live Unlimited Boost Pass lifts the balance cap on every boost this
    // game offers until it lapses (see tables/48_boost_unlimited_pass.xs),
    // and lifts the two-pick limit with it: a pass holder can fire any of
    // the game's boosts, picked or not. The per-attempt rule below still
    // applies unchanged, so a pass buys volume across a session and never a
    // second boost of the same kind inside one run.
    function.run "payment/boost_pass_status" {
      input = {
        feud_id       : $input.feud_id
        feud_player_id: $input.player_id
      }
    } as $pass
  
    var $unlimited {
      value = $pass.active == true
    }
  
    // Without a pass, only the player's two picks can be fired.
    function.run "feud/boost_loadout_resolve" {
      input = {
        feud_id       : $input.feud_id
        feud_player_id: $input.player_id
      }
    } as $resolved
  
    var $in_loadout {
      value = false
    }
  
    foreach ($resolved.loadout) {
      each as $lk {
        conditional {
          if ($lk == $input.boost_key) {
            var.update $in_loadout {
              value = true
            }
          }
        }
      }
    }
  
    precondition ($unlimited || $in_loadout) {
      error_type = "inputerror"
      error = "Pick this boost in Browse more boosts before using it"
    }
  
    // Balance lives in a per-type wallet, created on first touch.
    function.run "payment/boost_get_wallet" {
      input = {
        feud_id       : $input.feud_id
        feud_player_id: $input.player_id
        boost_key     : $input.boost_key
      }
    } as $wallet
  
    var $balance {
      value = $wallet.balance|first_notnull:0
    }
  
    precondition ($unlimited || $balance > 0) {
      error_type = "inputerror"
      error = "No boosts available"
    }
  
    //  One Boost of each type per attempt. A player holding several kinds may
    //  spend one of each in a single run, but never two of the same kind.
    // 
    //  Keyed on the run's one-time nonce, which is reissued for every attempt
    //  including replays — so this blocks a repeat of the same boost in the same
    //  run without ever locking a player out of their next one. When no nonce is
    //  present we fall back to "is this boost already spent but not yet attached
    //  to a submitted run", which is the same question asked a coarser way.
    var $already_used_this_attempt {
      value = 0
    }
  
    conditional {
      if (($input.attempt_nonce|first_notnull:"") != "") {
        db.query feud_boost_activation {
          where = $db.feud_boost_activation.feud_id == $input.feud_id && $db.feud_boost_activation.feud_player_id == $input.player_id && $db.feud_boost_activation.attempt_nonce == $input.attempt_nonce && $db.feud_boost_activation.boost_key == $input.boost_key
          return = {type: "count"}
        } as $nonce_activations
      
        var.update $already_used_this_attempt {
          value = $nonce_activations
        }
      }
    
      else {
        db.query feud_boost_activation {
          where = $db.feud_boost_activation.feud_id == $input.feud_id && $db.feud_boost_activation.feud_player_id == $input.player_id && $db.feud_boost_activation.boost_key == $input.boost_key && ($db.feud_boost_activation.attempt_id == null || $db.feud_boost_activation.attempt_id == 0)
          return = {type: "count"}
        } as $open_activations
      
        var.update $already_used_this_attempt {
          value = $open_activations
        }
      }
    }
  
    precondition ($already_used_this_attempt == 0) {
      error_type = "inputerror"
      error = "This Boost has already been used this attempt"
    }
  
    //  Per-boost effect length, falling back to the platform default.
    // 
    //  Resolved in steps rather than a first_notnull chain: an environment
    //  variable that isn't set comes back as an empty string, not null, so the
    //  chain would happily hand "" to to_int and produce 0 — which then fails
    //  the min:1 filter on feud_boost_activation.duration_ms. Anything below 1
    //  is treated as "not configured".
    var $duration_ms {
      value = $boost.duration_ms|first_notnull:0|to_int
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
      value = "now"
        |to_timestamp
        |add_secs_to_timestamp:$duration_secs
    }
  
    db.add feud_boost_activation {
      data = {
        feud_id       : $input.feud_id
        feud_player_id: $input.player_id
        boost_key     : $input.boost_key
        attempt_nonce : $input.attempt_nonce
        game_slug     : $input.game_slug
        duration_ms   : $duration_ms
        activated_at  : "now"|to_timestamp
        expires_at    : $expires_at
      }
    } as $activation
  
    // Under a live pass the wallet is neither read for permission nor
    // touched: the boost was already paid for by the pass, so debiting a
    // pack the player also happens to hold would charge them twice for the
    // same run. The balance sits untouched and is there again the moment the
    // pass lapses.
    var $new_balance {
      value = $balance
    }
  
    conditional {
      if ($unlimited) {
        // Still recorded, with delta 0: the ledger is the answer to "where
        // did my boost go", and a fired boost that cost nothing is exactly
        // the case somebody would ask about.
        db.add feud_boost_ledger {
          data = {
            feud_id       : $input.feud_id
            feud_player_id: $input.player_id
            boost_key     : $input.boost_key
            delta         : 0
            reason        : "activation"
            activation_id : $activation.id
            balance_after : $balance
            note          : "unlimited pass:" ~ ($pass.purchase_id|to_text)
          }
        } as $_unlimited_ledger
      }
    
      else {
        var.update $new_balance {
          value = $balance - 1
        }
      
        db.edit feud_boost_wallet {
          field_name = "id"
          field_value = $wallet.id
          data = {balance: $new_balance, updated_at: "now"|to_timestamp}
        } as $updated_wallet
      
        db.add feud_boost_ledger {
          data = {
            feud_id       : $input.feud_id
            feud_player_id: $input.player_id
            boost_key     : $input.boost_key
            delta         : 0 - 1
            reason        : "activation"
            activation_id : $activation.id
            balance_after : $new_balance
          }
        } as $_ledger
      }
    }
  }

  response = {
    activation_id       : $activation.id
    boost_key           : $input.boost_key
    duration_ms         : $duration_ms
    expires_at          : $expires_at
    balance_remaining   : $new_balance
    unlimited           : $unlimited
    unlimited_expires_at: $pass.expires_at
  }

  guid = "KMVYWc6W1HJcwYbKHDUe9AW_AI4"
}