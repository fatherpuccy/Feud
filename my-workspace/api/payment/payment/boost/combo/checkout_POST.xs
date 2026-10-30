//  Start a Stripe Checkout Session to buy this game's Boost Combo: one flat
//  price that credits some quantity of each of the player's two boosts (their
//  picks, or the game's free defaults until they pick).
//
//  Unlike payment/boost/checkout, there is no boost_key or bundles input — a
//  combo purchase is always exactly one unit of the game's one combo. Price
//  and per-boost quantity are read from the game's boost_combo row, never
//  from the request, exactly like boost_type prices the single-boost path.
query "payment/boost/combo/checkout" verb=POST {
  api_group = "Payment"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
  
    // Player session token issued at login/registration
    text player_token filters=trim|min:1
  
    // Path to send the player back to after Checkout, e.g. "/feud/my-feud"
    text return_path? filters=trim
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
        key           : "boost_combo_checkout:" ~ ($input.player_id|to_text)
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
  
    // Never take money for a combo the game can't deliver.
    db.get game_library {
      field_name = "id"
      field_value = $feud.game_id
    } as $game
  
    precondition ($game.boost_enabled|first_notnull:false) {
      error_type = "inputerror"
      error = "This game does not support Boost"
    }
  
    // The catalogue row is the price list. A game with no enabled combo
    // cannot be bought, which is what stops a client from calling this
    // endpoint for a game that never opted into the combo.
    db.query boost_combo {
      where = $db.boost_combo.game_id == $feud.game_id && $db.boost_combo.enabled == true
      return = {type: "single"}
    } as $combo
  
    precondition ($combo != null) {
      error_type = "inputerror"
      error = "The Boost Combo is not available for this game"
    }

    // The combo is the player's two picks (or the free defaults until they
    // pick), recorded on the purchase so settling credits exactly those two
    // even if the player changes their picks while paying.
    function.run "feud/boost_loadout_resolve" {
      input = {
        feud_id       : $input.feud_id
        feud_player_id: $input.player_id
      }
    } as $resolved

    precondition (($resolved.loadout|count) > 0) {
      error_type = "inputerror"
      error = "This game has no boosts to buy"
    }

    var $combo_label {
      value = ""
    }

    foreach ($resolved.loadout) {
      each as $lk {
        foreach ($resolved.catalogue) {
          each as $row {
            conditional {
              if ($row.boost_key == $lk) {
                var $short_name {
                  value = "/ Boost$/"|regex_replace:"":$row.name
                }

                conditional {
                  if ($combo_label == "") {
                    var.update $combo_label {
                      value = $short_name
                    }
                  }

                  else {
                    var.update $combo_label {
                      value = $combo_label ~ " + " ~ $short_name
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  
    precondition (($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"") != "") {
      error_type = "inputerror"
      error = "Payment provider is not configured"
    }
  
    // The combo's price is already the flat price for one combo — no
    // per-bundle multiplier like the single-boost path.
    var $total_amount {
      value = $combo.bundle_price_cents|first_notnull:0|to_int
    }
  
    precondition ($total_amount > 0) {
      error_type = "inputerror"
      error = "This combo is not priced"
    }
  
    var $bundle_size {
      value = $combo.bundle_size|first_notnull:0|to_int
    }
  
    conditional {
      if ($bundle_size < 1) {
        var.update $bundle_size {
          value = 4
        }
      }
    }
  
    var $currency {
      value = ($combo.currency|first_notnull:"")|to_text|to_lower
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
      value = $combo_label ~ " Combo — " ~ $feud.title
    }
  
    // Stripe's REST API is form-encoded, so nested fields use bracket keys.
    // Quantity is always 1: the combo's bundle_size is "how many of each
    // boost this grants", not a Stripe line-item multiplier.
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
        "metadata[combo_id]"                            : $combo.id|to_text
        "metadata[quantity_per_boost]"                  : $bundle_size|to_text
        "metadata[kind]"                                : "boost_combo"
        "metadata[boost_keys]"                          : $resolved.loadout|json_encode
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
    // corresponds to a real session we can verify later.
    db.add feud_boost_combo_purchase {
      data = {
        feud_id            : $input.feud_id
        feud_player_id     : $input.player_id
        combo_id           : $combo.id
        quantity_per_boost : $bundle_size
        total_amount_cents : $total_amount
        currency           : $currency
        status             : "pending"
        provider           : "stripe"
        provider_session_id: $session.id
        boost_keys         : $resolved.loadout
      }
    } as $purchase
  }

  response = {
    checkout_url      : $session.url
    session_id        : $session.id
    purchase_id       : $purchase.id
    combo_id          : $combo.id
    quantity_per_boost: $bundle_size
    total_amount_cents: $total_amount
    currency          : $currency
  }

  guid = "GTxy4PUMzQjRrGF8-vvcOVqDcdM"
}