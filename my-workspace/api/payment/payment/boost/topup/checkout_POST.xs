//  Start a Stripe Checkout to top up the player's boost balance
//  (docs/boost_balance_spec.md 3.4). Any whole-dollar amount from $5 to $200.
// 
//  The balance is the one shared by every player with the same email. A
//  player whose email already has a balance they haven't proved is theirs
//  (balance_link) can't top it up from here until they do.
// 
//  Metadata deliberately has no feud_id / feud_player_id keys: the webhook's
//  legacy paid-entry branch acts on those. The webhook settles top-ups in its
//  own branch before that one (see provider_webhook).
query "payment/boost/topup/checkout" verb=POST {
  api_group = "Payment"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token filters=trim|min:1
  
    // Whole dollars in cents: 500 to 20000, a multiple of 100.
    int amount_cents
  
    // Path to come back to after Checkout, e.g. "/feud/my-slug".
    text return_path? filters=trim
  }

  stack {
    function.run "payment/boosts_available" {
      input = {feud_id: $input.feud_id}
    } as $boosts_open
  
    precondition ($boosts_open) {
      error_type = "inputerror"
      error = "Boosts are not available right now"
    }
  
    function.run "utils/rate_limit_check" {
      input = {
        key           : "boost_topup_checkout:" ~ ($input.player_id|to_text)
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
  
    db.get game_library {
      field_name = "id"
      field_value = $feud.game_id
    } as $game
  
    precondition ($game.boost_enabled|first_notnull:false) {
      error_type = "inputerror"
      error = "This game does not support Boost"
    }
  
    var $cents_remainder {
      value = $input.amount_cents % 100
    }
  
    precondition ($input.amount_cents >= 500 && $input.amount_cents <= 20000 && $cents_remainder == 0) {
      error_type = "inputerror"
      error = "Choose a whole-dollar amount from $5 to $200"
    }
  
    precondition (($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"") != "") {
      error_type = "inputerror"
      error = "Payment provider is not configured"
    }
  
    function.run "balance/player_account" {
      input = {feud_player_id: $player.id}
    } as $balance
  
    precondition ($balance.status != "no_email") {
      error_type = "inputerror"
      error = "Add an email to your player account to top up"
    }
  
    precondition ($balance.status != "needs_proof") {
      error_type = "accessdenied"
      error = "This email already has Boost usage. Confirm it's yours first."
    }
  
    var $account_id {
      value = $balance.account_id
    }
  
    conditional {
      if ($balance.status == "none") {
        function.run "balance/ensure_account" {
          input = {
            email_canonical: $balance.email_canonical
            feud_player_id : $player.id
            linked_via     : "created"
          }
        } as $ensured
      
        var.update $account_id {
          value = $ensured.account_id
        }
      }
    }
  
    precondition ($balance.frozen != true) {
      error_type = "accessdenied"
      error = "Your Boost usage is on hold while a payment is reviewed"
    }
  
    var $app_base {
      value = ($env.APP_BASE_URL|first_notnull:"https://feuds.ca")|to_text
    }
  
    var $return_to {
      value = ($input.return_path|first_notnull:("/feud/" ~ $feud.slug))|to_text
    }
  
    var $success_url {
      value = $app_base ~ $return_to ~ "?topup_session={CHECKOUT_SESSION_ID}"
    }
  
    var $cancel_url {
      value = $app_base ~ $return_to ~ "?topup_cancelled=1"
    }
  
    api.request {
      url = "https://api.stripe.com/v1/checkout/sessions"
      method = "POST"
      params = {
        "mode"                                         : "payment"
        "success_url"                                  : $success_url
        "cancel_url"                                   : $cancel_url
        "client_reference_id"                          : "topup:" ~ ($account_id|to_text)
        "line_items[0][quantity]"                      : 1
        "line_items[0][price_data][currency]"          : "usd"
        "line_items[0][price_data][unit_amount]"       : $input.amount_cents
        "line_items[0][price_data][product_data][name]": "Feud Boost balance top-up"
        "metadata[kind]"                               : "boost_topup"
        "metadata[balance_account_id]"                 : $account_id|to_text
        "metadata[topup_feud_id]"                      : $input.feud_id|to_text
        "metadata[topup_player_id]"                    : $input.player_id|to_text
        "payment_intent_data[metadata][kind]"          : "boost_topup"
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
  
    db.add boost_balance_topup {
      data = {
        account_id         : $account_id
        feud_id            : $input.feud_id
        feud_player_id     : $player.id
        amount_cents       : $input.amount_cents
        currency           : "usd"
        status             : "pending"
        provider           : "stripe"
        provider_session_id: $session.id
        remaining_cents    : 0
      }
    } as $topup
  }

  response = {
    checkout_url: $session.url
    session_id  : $session.id
    topup_id    : $topup.id
    amount_cents: $input.amount_cents
  }

  guid = "VCgnKGWa0JtPb-cXCpGlX124fXk"
}