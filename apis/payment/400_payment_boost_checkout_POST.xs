// Start a Stripe Checkout Session to buy one kind of Boost for one feud.
//
// Boosts sell as a fixed bundle, never individually. Bundle size and price are
// read from the game's boost_type row, never from the request; the client may
// only choose which boost and how many bundles.
query "payment/boost/checkout" verb=POST {
  api_group = "Payment"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1

    // Player session token issued at login/registration
    text player_token filters=trim|min:1

    // Which boost to buy, e.g. "jetpack". Matches boost_type.boost_key.
    text boost_key filters=trim|min:1

    // How many bundles to buy in this transaction, not how many boosts
    int bundles?=1 filters=min:1|max:5

    // Path to send the player back to after Checkout, e.g. "/feud/my-feud"
    text return_path? filters=trim
  }

  stack {
    // Platform kill switch, checked before anything else so no Stripe session
    // can be created while boosts are unavailable.
    function.run "payment/boosts_available" {
      input = {
        feud_id: $input.feud_id
      }
    } as $boosts_open

    precondition ($boosts_open == true) {
      error_type = "inputerror"
      error = "Boosts are not available for purchase right now"
    }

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

    precondition (($game.boost_enabled|first_notnull:false) == true) {
      error_type = "inputerror"
      error = "This game does not support Boost"
    }

    // The catalogue row is the price list. A boost that isn't enabled for this
    // game cannot be bought, which is what stops a client from naming an
    // arbitrary boost_key and getting a wallet credited for it.
    db.query boost_type {
      where = $db.boost_type.game_id == $feud.game_id && $db.boost_type.boost_key == $input.boost_key && $db.boost_type.enabled == true
      return = {type: "single"}
    } as $boost

    precondition ($boost != null) {
      error_type = "inputerror"
      error = "This boost is not available for this game"
    }

    precondition (($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"") != "") {
      error_type = "inputerror"
      error = "Payment provider is not configured"
    }

    var $unit_amount {
      value = $boost.bundle_price_cents|first_notnull:0|to_int
    }

    precondition ($unit_amount > 0) {
      error_type = "inputerror"
      error = "This boost is not priced"
    }

    var $bundle_size {
      value = $boost.bundle_size|first_notnull:0|to_int
    }

    conditional {
      if ($bundle_size < 1) {
        var.update $bundle_size {
          value = 4
        }
      }
    }

    var $currency {
      value = ($boost.currency|first_notnull:"")|to_text|to_lower
    }

    conditional {
      if ($currency == "") {
        var.update $currency {
          value = "usd"
        }
      }
    }

    var $total_amount {
      value = $unit_amount * $input.bundles
    }

    // Boosts actually credited once this session is paid.
    var $boost_quantity {
      value = $bundle_size * $input.bundles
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
      value = ($bundle_size|to_text) ~ "x " ~ $boost.name ~ " — " ~ $feud.title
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
        "line_items[0][quantity]"                       : $input.bundles
        "line_items[0][price_data][currency]"           : $currency
        "line_items[0][price_data][unit_amount]"        : $unit_amount
        "line_items[0][price_data][product_data][name]" : $product_label
        "metadata[feud_id]"                             : $input.feud_id|to_text
        "metadata[feud_player_id]"                      : $input.player_id|to_text
        "metadata[boost_key]"                           : $input.boost_key
        "metadata[bundles]"                             : $input.bundles|to_text
        "metadata[bundle_size]"                         : $bundle_size|to_text
        "metadata[quantity]"                            : $boost_quantity|to_text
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
    //
    // quantity is boosts (what gets credited); unit_amount_cents is the price
    // of one bundle, so total = unit x bundles still holds for the settle check.
    db.add feud_boost_purchase {
      data = {
        feud_id            : $input.feud_id
        feud_player_id     : $input.player_id
        boost_key          : $input.boost_key
        quantity           : $boost_quantity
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
    checkout_url       : $session.url
    session_id         : $session.id
    purchase_id        : $purchase.id
    boost_key          : $input.boost_key
    bundles            : $input.bundles
    bundle_size        : $bundle_size
    quantity           : $boost_quantity
    bundle_amount_cents: $unit_amount
    total_amount_cents : $total_amount
    currency           : $currency
  }
  guid = "TM_jQb7FHMnLry2_HaJhUG5oMjA"
}
