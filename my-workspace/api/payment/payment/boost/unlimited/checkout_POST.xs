//  Start a Stripe Checkout Session to buy this game's Unlimited Boost Pass:
//  one flat price that lifts the balance cap on EVERY enabled Boost the game
//  offers, for a fixed window of hours.
// 
//  Shaped exactly like payment/boost/combo/checkout — no boost_key, no
//  bundles, always exactly one unit of the game's one pass. Price and window
//  are read from the game's boost_unlimited_pass row, never from the request,
//  for the same reason boost_type prices the single-boost path: the client
//  never gets to say what something costs or how long it lasts.
query "payment/boost/unlimited/checkout" verb=POST {
  api_group = "Payment"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
  
    // Player session token issued at login/registration
    text player_token filters=trim|min:1
  
    // Path to send the player back to after Checkout, e.g. "/feud/my-feud"
    text return_path? filters=trim
  
    // Which of the game's passes to buy (boost_unlimited_pass.id). Omitted
    // (arrives as 0): the timed pass, as before there was a choice.
    int pass_id?
  }

  stack {
    // Platform kill switch, checked before anything else so no Stripe session
    // can be created while boosts are unavailable.
    function.run "payment/boosts_available" {
      input = {feud_id: $input.feud_id}
    } as $boosts_open
  
    precondition ($boosts_open) {
      error_type = "inputerror"
      error = "Boosts are not available for purchase right now"
    }
  
    function.run "utils/rate_limit_check" {
      input = {
        key           : "boost_unlimited_checkout:" ~ ($input.player_id|to_text)
        max_requests  : 10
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
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found"
    }
  
    precondition ($feud.status == "active") {
      error_type = "inputerror"
      error = "Boosts can only be bought while the feud is live"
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
  
    // Never take money for a pass the game can't deliver.
    db.get game_library {
      field_name = "id"
      field_value = $feud.game_id
    } as $game
  
    precondition ($game.boost_enabled|first_notnull:false) {
      error_type = "inputerror"
      error = "This game does not support Boost"
    }
  
    // The catalogue row is the price list. A game with no enabled pass cannot
    // be bought, which is what stops a client from calling this endpoint for
    // a game that never opted into the pass.
    // A game can have a timed pass and a whole-feud pass, so pick by id when
    // one is named, else the timed one.
    var $pass {
      value = null
    }
  
    conditional {
      if ($input.pass_id > 0) {
        db.query boost_unlimited_pass {
          where = $db.boost_unlimited_pass.id == $input.pass_id && $db.boost_unlimited_pass.game_id == $feud.game_id && $db.boost_unlimited_pass.enabled == true
          return = {type: "single"}
        } as $named_pass
      
        var.update $pass {
          value = $named_pass
        }
      }
    
      else {
        db.query boost_unlimited_pass {
          where = $db.boost_unlimited_pass.game_id == $feud.game_id && $db.boost_unlimited_pass.enabled == true && $db.boost_unlimited_pass.until_feud_end != true
          return = {type: "single"}
        } as $timed_pass
      
        var.update $pass {
          value = $timed_pass
        }
      }
    }
  
    precondition ($pass != null) {
      error_type = "inputerror"
      error = "The Unlimited Boost Pass is not available for this game"
    }
  
    precondition (($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"") != "") {
      error_type = "inputerror"
      error = "Payment provider is not configured"
    }
  
    // Already a flat price for one pass — no per-bundle multiplier like the
    // single-boost path.
    var $total_amount {
      value = $pass.price_cents|first_notnull:0|to_int
    }
  
    precondition ($total_amount > 0) {
      error_type = "inputerror"
      error = "This pass is not priced"
    }
  
    var $duration_hours {
      value = $pass.duration_hours|first_notnull:0|to_int
    }
  
    conditional {
      if ($duration_hours < 1) {
        var.update $duration_hours {
          value = 6
        }
      }
    }
  
    // A whole-feud pass runs to the feud's end; record the hours left for
    // reference. Settlement sets the real expiry to end_time.
    var $whole_feud {
      value = $pass.until_feud_end == true
    }
  
    conditional {
      if ($whole_feud && $end_ms != null) {
        var $hours_left {
          value = (($end_ms - $now_ms) / 3600000)|ceil
        }
      
        var.update $duration_hours {
          value = $hours_left|to_int
        }
      
        conditional {
          if ($duration_hours < 1) {
            var.update $duration_hours {
              value = 1
            }
          }
        }
      }
    }
  
    var $currency {
      value = ($pass.currency|first_notnull:"")|to_text|to_lower
    }
  
    conditional {
      if ($currency == "") {
        var.update $currency {
          value = "usd"
        }
      }
    }
  
    var $app_base {
      value = ($env.APP_BASE_URL|first_notnull:"https://feuds.ca")|to_text
    }
  
    var $return_to {
      value = ($input.return_path|first_notnull:("/feud/" ~ $feud.slug))|to_text
    }
  
    var $success_url {
      value = $app_base ~ $return_to ~ "?boost_session={CHECKOUT_SESSION_ID}"
    }
  
    var $cancel_url {
      value = $app_base ~ $return_to ~ "?boost_cancelled=1"
    }
  
    var $product_label {
      value = $pass.name ~ " — " ~ $feud.title
    }
  
    // Stripe's REST API is form-encoded, so nested fields use bracket keys.
    // Quantity is always 1: the pass's duration_hours is the window it opens,
    // not a Stripe line-item multiplier.
    api.request {
      url = "https://api.stripe.com/v1/checkout/sessions"
      method = "POST"
      params = {
        "mode"                                          : "payment"
        "success_url"                                   : $success_url
        "cancel_url"                                    : $cancel_url
        "client_reference_id"                           : ($input.feud_id|to_text) ~ ":" ~ ($input.player_id|to_text)
        "line_items[0][quantity]"                       : 1
        "line_items[0][price_data][currency]"           : $currency
        "line_items[0][price_data][unit_amount]"        : $total_amount
        "line_items[0][price_data][product_data][name]" : $product_label
        "metadata[feud_id]"                             : $input.feud_id|to_text
        "metadata[feud_player_id]"                      : $input.player_id|to_text
        "metadata[pass_id]"                             : $pass.id|to_text
        "metadata[duration_hours]"                      : $duration_hours|to_text
        "metadata[kind]"                                : "boost_unlimited"
      }
    
      headers = []
        |push:"Authorization: Bearer " ~ $env.PAYMENT_PROVIDER_API_KEY
        |push:"Content-Type: application/x-www-form-urlencoded"
        |push:"Accept: application/json"
    } as $stripe_response
  
    precondition ($stripe_response.response.status >= 200 && $stripe_response.response.status < 300) {
      error_type = "inputerror"
      error = "Could not start checkout. Please try again."
    }
  
    var $session {
      value = $stripe_response.response.result
    }
  
    precondition (($session.id|first_notnull:"") != "" && ($session.url|first_notnull:"") != "") {
      error_type = "inputerror"
      error = "Checkout session was not created"
    }
  
    // Recorded only after Stripe accepted the session, so every pending row
    // corresponds to a real session we can verify later. starts_at and
    // expires_at stay unset until the payment actually settles — an unpaid
    // row must never look like a live pass.
    db.add feud_boost_unlimited_purchase {
      data = {
        feud_id            : $input.feud_id
        feud_player_id     : $input.player_id
        pass_id            : $pass.id
        duration_hours     : $duration_hours
        total_amount_cents : $total_amount
        currency           : $currency
        status             : "pending"
        provider           : "stripe"
        provider_session_id: $session.id
      }
    } as $purchase
  }

  response = {
    checkout_url      : $session.url
    session_id        : $session.id
    purchase_id       : $purchase.id
    pass_id           : $pass.id
    duration_hours    : $duration_hours
    total_amount_cents: $total_amount
    currency          : $currency
  }

  guid = "vObHzijBp4yV49ABwj58qIW4q2Y"
}