// Initiates a Stripe Checkout Session for a feud entry and returns the redirect URL.
query payment_checkout verb=POST {
  api_group = "Payment"

  input {
    int feud_id filters=min:1
    int feud_player_id? filters=min:1
    text full_name?
    text email?
    text address?
    text phone?
    text username?
    text referral_code?
  }

  stack {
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
      error = "Feud is not active"
    }
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $end_ms {
      value = $feud.end_time|to_ms
    }
  
    precondition ($end_ms == null || $now_ms <= $end_ms) {
      error_type = "inputerror"
      error = "Feud has ended"
    }
  
    var $feud_player_id {
      value = $input.feud_player_id
    }
  
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.feud_player_id == $feud_player_id
      return = {type: "list"}
    } as $entries
  
    var $entry {
      value = $entries|first
    }
  
    var $entry_id {
      value = null
    }
  
    conditional {
      if ($entry != null) {
        var.update $entry_id {
          value = $entry.id
        }
      }
    }
  
    var $entry_fee_amount {
      value = $feud.entry_fee_amount
    }
  
    precondition ($entry_fee_amount != null && $entry_fee_amount > 0) {
      error_type = "inputerror"
      error = "Entry fee must be greater than 0"
    }
  
    function.run "payment/normalize_currency" {
      input = {currency: $feud.entry_fee_currency}
    } as $currency_info
  
    var $entry_fee_currency {
      value = $currency_info.currency
    }
  
    var $player_username {
      value = $input.username|trim
    }
  
    var $player_referral_code {
      value = $player_username
    }
  
    precondition ($player_username != null && $player_username != "") {
      error_type = "inputerror"
      error = "Username is required"
    }
  
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.id == $feud_player_id
      return = {type: "list"}
    } as $existing_players
  
    var $player_record {
      value = $existing_players|first
    }
  
    precondition ($player_record != null) {
      error_type = "notfound"
      error = "Player registration not found for this feud. Please register first."
    }
  
    // --- Stripe Checkout Session creation ---
  
    var $secret_key {
      value = ($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"")|trim
    }
  
    precondition ($secret_key != "") {
      error_type = "inputerror"
      error = "Payment provider is not configured."
    }
  
    var $app_base_url {
      value = ($env.APP_BASE_URL|first_notnull:"https://feuds.ca")|trim
    }
  
    // Convert amount to smallest currency unit (cents for USD/CAD/EUR, units for JPY)
    var $unit_amount {
      value = $entry_fee_amount
    }
  
    conditional {
      if ($currency_info.exponent == 2) {
        var.update $unit_amount {
          value = ($entry_fee_amount * 100)|round:0
        }
      }
    }
  
    conditional {
      if ($currency_info.exponent == 0) {
        var.update $unit_amount {
          value = $entry_fee_amount|round:0
        }
      }
    }
  
    var $currency_lower {
      value = $entry_fee_currency|to_lower
    }
  
    var $product_title {
      value = "Feud Entry - " ~ ($feud.title|slice:0:100)
    }
  
    var $success_url {
      value = $app_base_url ~ "/feud/" ~ $feud.slug ~ "?payment_status=success&feud_id=" ~ ($feud.id|to_text) ~ "&player_id=" ~ ($player_record.id|to_text)
    }
  
    var $cancel_url {
      value = $app_base_url ~ "/feud/" ~ $feud.slug ~ "?payment_status=cancelled"
    }
  
    // Build Stripe Checkout Session params using bracket notation for form encoding
    var $stripe_params {
      value = {}
        |set:"mode":"payment"
        |set:"success_url":$success_url
        |set:"cancel_url":$cancel_url
        |set:"line_items[0][price_data][currency]":$currency_lower
        |set:"line_items[0][price_data][unit_amount]":$unit_amount
        |set:"line_items[0][price_data][product_data][name]":$product_title
        |set:"line_items[0][quantity]":"1"
        |set:"metadata[feud_id]":($feud.id|to_text)
        |set:"metadata[feud_player_id]":($player_record.id|to_text)
        |set:"metadata[entry_id]":($entry_id != null ? ($entry_id|to_text) : "")
        |set:"metadata[username]":($input.username|first_notnull:"")
        |set:"metadata[referrer_code_used]":($input.referral_code|first_notnull:"")
    }
  
    // Prefill customer email if available
    var $consumer_email {
      value = ($input.email|first_notnull:"")|trim
    }
  
    conditional {
      if ($consumer_email != "") {
        var.update $stripe_params {
          value = $stripe_params
            |set:"customer_email":$consumer_email
        }
      }
    }
  
    var $stripe_response {
      value = {}
    }
  
    var $checkout_url {
      value = ""
    }
  
    var $stripe_session_id {
      value = ""
    }
  
    var $payment_record {
      value = {}
    }
  
    try_catch {
      try {
        api.request {
          url = "https://api.stripe.com/v1/checkout/sessions"
          method = "POST"
          params = $stripe_params
          headers = []
            |push:"Authorization: Bearer " ~ $secret_key
            |push:"Content-Type: application/x-www-form-urlencoded"
        } as $stripe_response
      
        conditional {
          if ($stripe_response.response.status >= 400) {
            var $stripe_error_msg {
              value = ($stripe_response.response.result.error.message|first_notnull:"Stripe returned an error.")|to_text
            }
          
            throw {
              name = "PaymentProviderError"
              value = $stripe_error_msg
            }
          }
        }
      
        var.update $checkout_url {
          value = ($stripe_response.response.result.url|first_notnull:"")|trim
        }
      
        precondition ($checkout_url != "") {
          error_type = "inputerror"
          error = "Payment provider did not return a checkout URL."
        }
      
        var.update $stripe_session_id {
          value = ($stripe_response.response.result.id|first_notnull:"")|to_text
        }
      
        var $stripe_payment_intent {
          value = ($stripe_response.response.result.payment_intent|first_notnull:"")|to_text
        }
      
        db.add feud_payment {
          data = {
            feud_id             : $feud.id
            entry_id            : $entry_id
            feud_player_id      : $feud_player_id
            amount              : $entry_fee_amount
            currency            : $entry_fee_currency
            status              : "authorized"
            provider            : "stripe"
            provider_ref        : $stripe_session_id
            provider_order_id   : $stripe_payment_intent
            provider_payload_raw: $stripe_params
            full_name           : $input.full_name
            email               : $input.email
            address             : $input.address
            phone               : $input.phone
            username            : $input.username
            referral_code       : $player_referral_code
            referrer_code_used  : $input.referral_code
          }
        } as $payment_record
      }
    
      catch {
        var $error_message {
          value = $error.message
            |first_notnull:$error.result.message
            |first_notnull:$error.result
            |first_notnull:"An unexpected error occurred processing the payment."
        }
      
        throw {
          name = "PaymentError"
          value = $error_message
        }
      }
    }
  }

  response = {
    redirect_url  : $checkout_url
    payment_id    : $payment_record.id
    entry_id      : $entry_id
    feud_player_id: $player_record.id
    registration  : ```
      {
        full_name         : $input.full_name
        email             : $input.email
        address           : $input.address
        phone             : $input.phone
        username          : $input.username
        referral_code     : $player_referral_code
        referrer_code_used: $input.referral_code
        status            : $player_record.status
      }
      ```
  }

  guid = "A_G417h4fluyjC6ucpDK5vBBmNg"
}