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
  
    // A live Unlimited Boost Pass (sold before the balance model) pays for
    // every boost the game offers until it lapses, and keeps the pass's own
    // rule of one of each per attempt instead of the two-boost limit below.
    function.run "payment/boost_pass_status" {
      input = {
        feud_id       : $input.feud_id
        feud_player_id: $input.player_id
      }
    } as $pass
  
    var $unlimited {
      value = $pass.active == true
    }
  
    //   Per attempt (docs/boost_balance_spec.md 3.1): at most TWO boosts,
    //   chosen freely during the run, and the same one twice is allowed (user's
    //   rule, 2026-12-05). Two is the skill rule: more turns a run into a
    //   button-pushing contest.
    //   A player holding a live Unlimited Pass bought before the balance model
    //   keeps what that pass was sold as (every boost, one of each, no cap)
    //   until it lapses.
    // 
    //   Keyed on the run's one-time nonce, which is reissued for every attempt
    //   including replays. When no nonce is present we fall back to boosts
    //   spent but not yet attached to a submitted run, the same question asked
    //   a coarser way.
    var $already_used_this_attempt {
      value = 0
    }
  
    var $boosts_this_attempt {
      value = 0
    }
  
    var $attempt_nonce_key {
      value = ($input.attempt_nonce|first_notnull:"")|to_text
    }
  
    var $attempt_activations {
      value = []
    }
  
    conditional {
      if ($attempt_nonce_key != "") {
        db.query feud_boost_activation {
          where = $db.feud_boost_activation.feud_id == $input.feud_id && $db.feud_boost_activation.feud_player_id == $input.player_id && $db.feud_boost_activation.attempt_nonce == $attempt_nonce_key
          return = {type: "list"}
        } as $nonce_activations
      
        var.update $attempt_activations {
          value = $nonce_activations
        }
      }
    
      else {
        db.query feud_boost_activation {
          where = $db.feud_boost_activation.feud_id == $input.feud_id && $db.feud_boost_activation.feud_player_id == $input.player_id && ($db.feud_boost_activation.attempt_id == null || $db.feud_boost_activation.attempt_id == 0)
          return = {type: "list"}
        } as $open_activations
      
        var.update $attempt_activations {
          value = $open_activations
        }
      }
    }
  
    // Every row is one boost fired this attempt, repeats included.
    foreach ($attempt_activations) {
      each as $prior {
        var.update $boosts_this_attempt {
          value = $boosts_this_attempt + 1
        }
      
        conditional {
          if ($prior.boost_key == $input.boost_key) {
            var.update $already_used_this_attempt {
              value = $already_used_this_attempt + 1
            }
          }
        }
      }
    }
  
    // One of each applies only under a live pass, which has no cap otherwise.
    precondition ($unlimited == false || $already_used_this_attempt == 0) {
      error_type = "inputerror"
      error = "This Boost has already been used this attempt"
    }
  
    precondition ($unlimited || $boosts_this_attempt < 2) {
      error_type = "inputerror"
      error = "You can use up to 2 Boosts per attempt"
    }
  
    // What pays for this use, in order (spec 3.2): a live pass; then a free
    // or previously bought boost of this kind (the per-feud wallet count);
    // then the prepaid balance at the boost's per-use price.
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
  
    var $pay_with {
      value = "balance"
    }
  
    conditional {
      if ($unlimited) {
        var.update $pay_with {
          value = "pass"
        }
      }
    
      elseif ($balance > 0) {
        var.update $pay_with {
          value = "wallet"
        }
      }
    }
  
    var $price_cents {
      value = $boost.use_price_cents|first_notnull:0|to_int
    }
  
    var $money_account_id {
      value = 0
    }
  
    conditional {
      if ($pay_with == "balance") {
        precondition ($price_cents > 0) {
          error_type = "inputerror"
          error = "No boosts available"
        }
      
        function.run "balance/player_account" {
          input = {feud_player_id: $input.player_id}
        } as $money
      
        precondition ($money.status != "needs_proof") {
          error_type = "inputerror"
          error = "Confirm your Boost usage to use it here"
        }
      
        precondition ($money.status == "linked") {
          error_type = "inputerror"
          error = "No boosts available"
        }
      
        precondition ($money.frozen != true) {
          error_type = "inputerror"
          error = "Your Boost usage is on hold while a payment is reviewed"
        }
      
        precondition ($money.total_cents >= $price_cents) {
          error_type = "inputerror"
          error = "Not enough Boost usage"
        }
      
        var.update $money_account_id {
          value = $money.account_id
        }
      }
    }
  
    //   Per-boost effect length, falling back to the platform default.
    // 
    //   Resolved in steps rather than a first_notnull chain: an environment
    //   variable that isn't set comes back as an empty string, not null, so the
    //   chain would happily hand "" to to_int and produce 0 — which then fails
    //   the min:1 filter on feud_boost_activation.duration_ms. Anything below 1
    //   is treated as "not configured".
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
  
    var $new_balance {
      value = $balance
    }
  
    var $money_charged_cents {
      value = 0
    }
  
    var $money_left_cents {
      value = 0
    }
  
    // The activation and its payment land together or not at all: if the
    // balance write loses a race with another spend, nothing fires and
    // nothing is charged.
    db.transaction {
      stack {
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
      
        conditional {
          if ($pay_with == "pass") {
            // Still recorded, with delta 0: the ledger is the answer to "where
            // did my boost go", and a fired boost that cost nothing is exactly
            // the case somebody would ask about. The wallet is left alone so
            // nothing is charged twice for the same run.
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
        
          elseif ($pay_with == "wallet") {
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
        
          else {
            function.run "balance/spend" {
              input = {
                account_id    : $money_account_id
                price_cents   : $price_cents
                feud_id       : $input.feud_id
                feud_player_id: $input.player_id
                boost_key     : $input.boost_key
                activation_id : $activation.id
              }
            } as $spent
          
            var.update $money_charged_cents {
              value = $spent.paid_part + $spent.credit_part
            }
          
            var.update $money_left_cents {
              value = $spent.paid_after + $spent.credit_after
            }
          }
        }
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
    paid_with           : $pay_with
    price_cents         : $price_cents
    money_charged_cents : $money_charged_cents
    money_left_cents    : $money_left_cents
  }

  guid = "KMVYWc6W1HJcwYbKHDUe9AW_AI4"
}