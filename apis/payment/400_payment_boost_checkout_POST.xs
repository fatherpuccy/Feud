// Start a Stripe Checkout Session to buy Boosts for one feud.
//
// The price is read from the server environment, never from the request. The
// client may only choose how many boosts to buy, within a hard cap.
query "payment/boost/checkout" verb=POST {
  api_group = "Payment"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1

    // Player session token issued at login/registration
    text player_token filters=trim|min:1

    // How many boosts to buy in this transaction
    int quantity?=1 filters=min:1|max:10

    // Path to send the player back to after Checkout, e.g. "/feud/my-feud"
    text return_path? filters=trim
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "boost_checkout:" ~ ($input.player_id|to_text)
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

    // Never take money for a boost the game can't deliver.
    db.get game_library {
      field_name = "id"
      field_value = $feud.game_id
    } as $game

    precondition ($game != null && $game.boost_enabled == true) {
      error_type = "inputerror"
      error = "This game does not support Boost"
    }

    precondition (($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"") != "") {
      error_type = "inputerror"
      error = "Payment provider is not configured"
    }

    // Server-side price. BOOST_PRICE_CENTS lets pricing move without a deploy.
    //
    // Resolved with an explicit floor rather than a first_notnull chain: an
    // unset environment variable comes back as an empty string, not null, and
    // ""|to_int is 0 — which would create a Stripe session for $0.00.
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

    var $total_amount {
      value = $unit_amount * $input.quantity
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
      value = "Feud Boost — " ~ $feud.title
    }

    // Stripe's REST API is form-encoded, so nested fields use bracket keys.
    api.request {
      url = "https://api.stripe.com/v1/checkout/sessions"
      method = "POST"
      params = {
        "mode"                                          : "payment"
        "success_url"                                   : $success_url
        "cancel_url"                                    : $cancel_url
        "client_reference_id"                           : ($input.feud_id|to_text) ~ ":" ~ ($input.player_id|to_text)
        "line_items[0][quantity]"                       : $input.quantity
        "line_items[0][price_data][currency]"           : $currency
        "line_items[0][price_data][unit_amount]"        : $unit_amount
        "line_items[0][price_data][product_data][name]" : $product_label
        "metadata[feud_id]"                             : $input.feud_id|to_text
        "metadata[feud_player_id]"                      : $input.player_id|to_text
        "metadata[quantity]"                            : $input.quantity|to_text
        "metadata[kind]"                                : "boost"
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
    db.add feud_boost_purchase {
      data = {
        feud_id            : $input.feud_id
        feud_player_id     : $input.player_id
        quantity           : $input.quantity
        unit_amount_cents  : $unit_amount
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
    quantity          : $input.quantity
    unit_amount_cents : $unit_amount
    total_amount_cents: $total_amount
    currency          : $currency
  }
  guid = "TM_jQb7FHMnLry2_HaJhUG5oMjA"
}
