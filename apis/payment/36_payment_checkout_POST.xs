// Initiates a Stripe payment intent for a game pass purchase. Validates game existence and entry fee, creates pending database records, and returns the Stripe client secret.
query payment_checkout verb=POST {
  api_group = "Payment"
  auth = "user"

  input {
    // The ID of the game to purchase a pass for
    int game_id
  }

  stack {
    db.get game {
      field_name = "id"
      field_value = $input.game_id
    } as $game
  
    precondition ($game) {
      error_type = "notfound"
      error = "Game not found"
    }
  
    // Ensure the game has a valid entry fee before attempting payment
    precondition ($game.entry_fee > 0) {
      error_type = "inputerror"
      error = "Game entry fee must be greater than 0"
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
            |set:"amount":($game.entry_fee * 100)
            |set:"currency":"usd"
            |set:"metadata[user_id]":$auth.id
            |set:"metadata[game_id]":$game.id
            |set:"automatic_payment_methods[enabled]":"true"
          headers = []
            |push:("Authorization: Bearer " ~ $env.STRIPE_SECRET_KEY)
            |push:"Content-Type: application/x-www-form-urlencoded"
        } as $stripe_response
      
        conditional {
          if ($stripe_response.response.status >= 400) {
            // Extract the specific error message from Stripe's response body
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
      
        // Create a pending game pass record
        db.add game_pass {
          data = {
            user_id       : $auth.id
            game_id       : $game.id
            purchase_date : "now"
            payment_status: "pending"
            created_at    : "now"
          }
        } as $new_game_pass
      
        db.add payments {
          data = {
            user_id                 : $auth.id
            game_id                 : $game.id
            amount                  : $game.entry_fee
            currency                : "usd"
            status                  : "pending"
            stripe_payment_intent_id: $stripe_response.response.result.id
            game_pass_id            : $new_game_pass.id
            created_at              : "now"
          }
        } as $payment_record
      }
    
      catch {
        // Robust error extraction to handle various error structures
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
  }
}