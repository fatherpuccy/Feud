// Initiates a Stripe payment intent for a feud entry and returns the client secret.
query payment_checkout verb=POST {
  api_group = "Payment"
  auth = "user"

  input {
    // Feud id to purchase an entry for
    int feud_id filters=min:1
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
  
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.user_id == $auth.id
      return = {type: "list"}
    } as $entries
  
    var $entry {
      value = $entries|first
    }
  
    conditional {
      if ($entry == null) {
        db.add feud_entry {
          data = {
            feud_id: $input.feud_id
            user_id: $auth.id
            status : "pending_payment"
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
      value = $feud.entry_fee_usd|first_notnull:6
    }
  
    precondition ($entry_fee > 0) {
      error_type = "inputerror"
      error = "Entry fee must be greater than 0"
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
            |set:"currency":"usd"
            |set:"metadata[user_id]":$auth.id
            |set:"metadata[feud_id]":$feud.id
            |set:"metadata[entry_id]":$entry.id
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
            feud_id     : $feud.id
            entry_id    : $entry.id
            user_id     : $auth.id
            amount_usd  : $entry_fee
            status      : "authorized"
            provider_ref: $stripe_response.response.result.id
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
    client_secret: $stripe_response.response.result.client_secret
    payment_id   : $payment_record.id
    entry_id     : $entry.id
  }
}