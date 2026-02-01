// Initiates a Stripe payment intent for a feud entry and returns the client secret.
query payment_checkout verb=POST {
  api_group = "Payment"
  auth = "user"

  input {
    // Feud id to purchase an entry for
    int feud_id filters=min:1
  
    // Registration details
    text full_name?
  
    text email?
    text address?
    text phone?
    text username?
    // Optional plaintext password (will be hashed server-side if provided)
    text password?
  
    // Optional referral code used by the entrant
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
  
    // Authenticated players are identified by their feud_player.id
    var $feud_player_id {
      value = $auth.id
    }
  
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.feud_player_id == $feud_player_id
      return = {type: "list"}
    } as $entries
  
    var $entry {
      value = $entries|first
    }
  
    conditional {
      if ($entry == null) {
        db.add feud_entry {
          data = {
            feud_id       : $input.feud_id
            feud_player_id: $feud_player_id
            status        : "pending_payment"
          }
        } as $entry
      }
    
      elseif ($entry.status == "paid") {
        throw {
          name = "PaymentError"
          value = "Entry already paid"
        }
      }
    }
  
    var $entry_fee {
      value = $feud.entry_fee_usd
    }
  
    precondition ($entry_fee != null && $entry_fee > 0) {
      error_type = "inputerror"
      error = "Entry fee must be greater than 0"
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
  
    // Upsert player registration details tied to this feud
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
  
    // Only update password_hash if a password was provided
    var $raw_password {
      value = $input.password|first_notnull:""
    }

    conditional {
      if ($raw_password != "") {
        var $password_hash {
          value = $raw_password|sha256
        }

        db.edit feud_player {
          field_name = "id"
          field_value = $player_record.id
          data = {
            full_name         : $input.full_name
            email             : $input.email
            address           : $input.address
            phone             : $input.phone
            username          : $input.username
            password_hash     : $password_hash
            referral_code     : $player_referral_code
            referrer_code_used: $input.referral_code
            status            : "registered"
          }
        } as $player_record

      }
      else {
        db.edit feud_player {
          field_name = "id"
          field_value = $player_record.id
          data = {
            full_name         : $input.full_name
            email             : $input.email
            address           : $input.address
            phone             : $input.phone
            username          : $input.username
            referral_code     : $player_referral_code
            referrer_code_used: $input.referral_code
            status            : "registered"
          }
        } as $player_record
      }
    }
  
    var $stripe_response {
      value = {}
    }
  
    var $payment_record {
      value = {}
    }
  
    try_catch {
      try {
        api.request {
          url = "https://api.stripe.com/v1/payment_intents"
          method = "POST"
          params = {}
            |set:"amount":$entry_fee * 100
            |round
            |to_int
            |set:"currency":"usd"
            |set:"metadata[feud_player_id]":$player_record.id
            |set:"metadata[feud_id]":$feud.id
            |set:"metadata[entry_id]":$entry.id
            |set:"metadata[full_name]":$input.full_name
            |set:"metadata[email]":$input.email
            |set:"metadata[address]":$input.address
            |set:"metadata[phone]":$input.phone
            |set:"metadata[username]":$input.username
            |set:"metadata[referrer_code_used]":$input.referral_code
            |set:"automatic_payment_methods[enabled]":"true"
          headers = []
            |push:"Authorization: Bearer " ~ $env.STRIPE_SECRET_KEY
            |push:"Content-Type: application/x-www-form-urlencoded"
        } as $stripe_response
      
        conditional {
          if ($stripe_response.status_code >= 400) {
            var $stripe_error_message {
              value = $stripe_response.body.error.message
                |first_notnull:"An unknown error occurred with Stripe."
            }
          
            throw {
              name = "StripeAPIError"
              value = $stripe_error_message
            }
          }
        }
      
        db.add feud_payment {
          data = {
            feud_id           : $feud.id
            entry_id          : $entry.id
            feud_player_id    : $feud_player_id
            amount_usd        : $entry_fee
            status            : "authorized"
            provider_ref      : $stripe_response.body.id
            full_name         : $input.full_name
            email             : $input.email
            address           : $input.address
            phone             : $input.phone
            username          : $input.username
            referral_code     : $player_referral_code
            referrer_code_used: $input.referral_code
          }
        } as $payment_record
      
        db.edit feud_entry {
          field_name = "id"
          field_value = $entry.id
          data = {
            payment_id: $payment_record.id
            status    : "pending_payment"
          }
        } as $entry
      }
    
      catch {
        var $error_message {
          value = $error.message
            |first_notnull:$error.result.error.message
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
    client_secret : $stripe_response.body.client_secret
    payment_id    : $payment_record.id
    entry_id      : $entry.id
    feud_player_id: $player_record.id
    registration  : ```
      {
        full_name         : $player_record.full_name
        email             : $player_record.email
        address           : $player_record.address
        phone             : $player_record.phone
        username          : $player_record.username
        referral_code     : $player_record.referral_code
        referrer_code_used: $player_record.referrer_code_used
        status            : $player_record.status
      }
      ```
  }
}