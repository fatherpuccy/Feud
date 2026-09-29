// Stripe call for the payout system only. Uses PAYOUT_PROVIDER_API_KEY, which is
// the sandbox key while payouts are tested and the live key at launch; checkout
// keeps using PAYMENT_PROVIDER_API_KEY. Throws on any non-2xx response.
function "payout/stripe_request" {
  input {
    // e.g. "/v1/transfers" or "/v1/payment_intents/pi_123?expand[]=latest_charge"
    text path filters=trim|min:1
  
    text method?=GET filters=trim
  
    // Form fields for POST requests
    json params?
  
    // Sent as Idempotency-Key on POSTs so a retry can never duplicate money movement
    text idempotency_key? filters=trim
  }

  stack {
    var $key {
      value = ($env.PAYOUT_PROVIDER_API_KEY|first_notnull:"")|trim
    }
  
    precondition ($key != "") {
      error_type = "inputerror"
      error = "PAYOUT_PROVIDER_API_KEY is not configured."
    }
  
    var $headers {
      value = []
        |push:"Authorization: Bearer " ~ $key
        |push:"Accept: application/json"
    }
  
    conditional {
      if ($input.method == "POST") {
        var.update $headers {
          value = $headers
            |push:"Content-Type: application/x-www-form-urlencoded"
        }
      
        conditional {
          if (($input.idempotency_key|first_notnull:"") != "") {
            var.update $headers {
              value = $headers
                |push:"Idempotency-Key: " ~ $input.idempotency_key
            }
          }
        }
      }
    }
  
    api.request {
      url = "https://api.stripe.com" ~ $input.path
      method = $input.method
      params = $input.params|first_notnull:{}
      headers = $headers
      timeout = 30
    } as $stripe_response
  
    conditional {
      if ($stripe_response.response.status < 200 || $stripe_response.response.status >= 300) {
        throw {
          name = "PaymentProviderError"
          value = (($stripe_response.response.result.error.message|first_notnull:"")|to_text)|first_notempty:"Stripe request failed."
        }
      }
    }
  }

  response = $stripe_response.response.result
  guid = "R3uHjFYPZYwCo6-5HMO3YRdQsdU"
}