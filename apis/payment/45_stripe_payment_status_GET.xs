// Retrieves the status of a Stripe payment intent using the payment_id.
query "stripe/payment_status" verb=GET {
  api_group = "Payment"
  auth = "user"

  input {
    // The ID of the Stripe Payment Intent to retrieve.
    // Stripe Payment Intent ID
    text payment_id filters=trim|min:1
  }

  stack {
    // Initialize a variable to store the result of the Stripe API call.
    var $stripe_api_result {
      value = null
    }
  
    // Attempt to make the Stripe API request and handle potential errors.
    try_catch {
      try {
        // Make an API request to Stripe to retrieve payment details.
        api.request {
          url = "https://api.stripe.com/v1/payment_intents/" ~ $input.payment_id
          method = "GET"
          headers = []
            |push:("Authorization: Bearer " ~ $env.STRIPE_SECRET_KEY)
            |push:"Content-Type: application/x-www-form-urlencoded"
          timeout = 30
        } as $stripe_response
      
        // Check if the Stripe API request was successful (HTTP 2xx status code).
        conditional {
          if ($stripe_response.status_code >= 200 && $stripe_response.status_code < 300) {
            var.update $stripe_api_result {
              value = $stripe_response.response.result
            }
          }
        
          else {
            // If Stripe API returns an error, log it and set an error message.
            debug.log {
              value = "Stripe API error: " ~ $stripe_response.status_code ~ " - " ~ $stripe_response.response.result.error.message
            }
          
            throw {
              name = "StripeApiError"
              value = "Failed to retrieve payment details from Stripe: " ~ $stripe_response.response.result.error.message
            }
          }
        }
      }
    
      catch {
        // Catch any network or unexpected errors during the API request.
        debug.log {
          value = "An unexpected error occurred during Stripe API call: " ~ $error.message
        }
      
        throw {
          name = "NetworkError"
          value = "An unexpected error occurred while connecting to Stripe: " ~ $error.message
        }
      }
    }
  
    // Process the response from the Stripe API to determine payment status.
    var $payment_status {
      value = $stripe_api_result.status
    }
  
    // Check the 'status' field in the Stripe response to verify if the payment was 'succeeded'.
    var $is_succeeded {
      value = $payment_status == "succeeded"
    }
  
    // Prepare the final response object.
    var $response_data {
      value = {
        payment_id    : $input.payment_id
        status        : $payment_status
        succeeded     : $is_succeeded
        stripe_details: $stripe_api_result
      }
    }
  }

  response = $response_data
}