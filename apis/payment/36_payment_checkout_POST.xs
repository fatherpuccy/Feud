// Initiates a payment provider hosted payment page for a feud entry and returns the redirect URL.
query payment_checkout verb=POST {
  api_group = "Payment"
  auth = "user"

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
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:checkout:" + ($auth.id|to_text) + ":" + ($input.feud_id|to_text)
        max_requests  : 3
        window_seconds: 60
      }
    } as $rl
  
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
  
    // --- Payment provider checkout generation ---
  
    var $api_key {
      value = ($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"")|trim
    }
  
    precondition ($api_key != "") {
      error_type = "inputerror"
      error = "Payment provider is not configured."
    }
  
    var $base_url {
      value = ($env.PAYMENT_PROVIDER_API_BASE_URL|first_notnull:"https://stage.api.centrobill.com")|trim
    }
  
    var $site_id {
      value = ($env.PAYMENT_PROVIDER_SITE_ID|first_notnull:"")|trim
    }
  
    precondition ($site_id != "") {
      error_type = "inputerror"
      error = "Payment site is not configured."
    }
  
    var $app_base_url {
      value = ($env.APP_BASE_URL|first_notnull:"https://feudgames.com")|trim
    }
  
    var $webhook_base_url {
      value = ($env.XANO_API_BASE_URL|first_notnull:"")|trim
    }
  
    precondition ($webhook_base_url != "") {
      error_type = "inputerror"
      error = "Webhook URL is not configured."
    }
  
    var $webhook_url {
      value = $webhook_base_url ~ "/api:EJJ0vu-B/provider_webhook"
    }
  
    var $redirect_url {
      value = $app_base_url ~ "/feud/" ~ $feud.slug ~ "?payment_status=success&feud_id=" ~ ($feud.id|to_text) ~ "&player_id=" ~ ($player_record.id|to_text)
    }
  
    // Amount in major units (decimal) as the payment provider expects
    var $amount_decimal {
      value = $entry_fee_amount
    }
  
    var $currency_upper {
      value = $entry_fee_currency|to_upper
    }
  
    var $product_title {
      value = "Feud Entry - " ~ ($feud.title|slice:0:100)
    }
  
    var $consumer_email {
      value = ($input.email|first_notnull:"")|trim
    }
  
    var $consumer_first_name {
      value = ($input.full_name|first_notnull:"")|trim
    }
  
    var $metadata {
      value = {}
        |set:"feud_id":($feud.id|to_text)
        |set:"feud_player_id":($player_record.id|to_text)
        |set:"entry_id":($entry_id != null ? ($entry_id|to_text) : "")
        |set:"username":($input.username|first_notnull:"")
        |set:"referrer_code_used":($input.referral_code|first_notnull:"")
    }
  
    var $sku_item {
      value = {
        siteId: $site_id
        title : $product_title
        price : [{
          offset  : "0d"
          amount  : $amount_decimal
          currency: $currency_upper
          repeat  : false
        }]
        url   : {
          ipnUrl     : $webhook_url
          redirectUrl: $redirect_url
        }
      }
    }
  
    var $cb_payload {
      value = {sku: [$sku_item], metadata: $metadata, ttl: 1800}
    }
  
    // Add consumer info if available
    var $consumer_obj {
      value = {}
    }
  
    var $external_id {
      value = "feud_player_" ~ ($player_record.id|to_text)
    }
  
    var.update $consumer_obj {
      value = $consumer_obj|set:"externalId":$external_id
    }
  
    conditional {
      if ($consumer_email != "") {
        var.update $consumer_obj {
          value = $consumer_obj|set:"email":$consumer_email
        }
      }
    }
  
    conditional {
      if ($consumer_first_name != "") {
        var.update $consumer_obj {
          value = $consumer_obj
            |set:"firstName":$consumer_first_name
        }
      }
    }
  
    var.update $cb_payload {
      value = $cb_payload|set:"consumer":$consumer_obj
    }
  
    var $cb_response {
      value = {}
    }
  
    var $payment_record {
      value = {}
    }
  
    try_catch {
      try {
        api.request {
          url = $base_url ~ "/paymentPage"
          method = "POST"
          params = $cb_payload
          headers = []
            |push:"Authorization: " ~ $api_key
            |push:"Content-Type: application/json"
            |push:"Accept: application/json"
        } as $cb_response
      
        conditional {
          if ($cb_response.status_code >= 400) {
            var $cb_error_message {
              value = ($cb_response.body.message|first_notnull:"Payment provider returned an error.")|to_text
            }
          
            throw {
              name = "PaymentProviderError"
              value = $cb_error_message
            }
          }
        }
      
        var $payment_page_url {
          value = ($cb_response.body.url|first_notnull:"")|trim
        }
      
        precondition ($payment_page_url != "") {
          error_type = "inputerror"
          error = "Payment provider did not return a checkout URL."
        }
      
        db.add feud_payment {
          data = {
            feud_id             : $feud.id
            entry_id            : $entry_id
            feud_player_id      : $feud_player_id
            amount              : $entry_fee_amount
            currency            : $entry_fee_currency
            status              : "authorized"
            provider            : "centrobill"
            provider_ref        : $payment_page_url
            provider_payload_raw: $cb_payload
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
    redirect_url  : $payment_page_url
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
}