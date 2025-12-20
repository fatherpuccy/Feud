// Handles Stripe webhook events to update payment statuses, issue game passes, and manage referral bonuses.
query stripe_webhook verb=POST {
  api_group = "Payment"

  input {
  }

  stack {
    util.get_raw_input {
      encoding = "json"
      exclude_middleware = false
    } as $raw_input
  
    // Initialize $verified before the conditional block to ensure it's always defined
    var $verified {
      value = false
    }
  
    conditional {
      if (($input.headers['stripe-signature']) != null) {
        var $sig_header {
          value = $input.headers['stripe-signature']
        }
      
        // Verify Stripe signature using helper function
        function.run "" {
          input = {
            raw_input : $raw_input
            sig_header: $sig_header
            secret    : $env.STRIPE_WEBHOOK_SECRET
          }
        } as $verified
      }
    
      elseif ($verified == false) {
        return {
          value = {error: "Invalid Stripe signature"}
        }
      }
    }
  
    // $raw_input is already parsed JSON because encoding = "json"
    var $payload {
      value = $raw_input
    }
  
    conditional {
      if ($payload.type == `checkout.session.completed`) {
        // Extract frequently used values
        var $user_id {
          value = $payload.data.object.client_reference_id
        }
      
        var $game_id {
          value = $payload.data.object.metadata.game_id
        }
      
        var $amount_total {
          value = $payload.data.object.amount_total / 100
        }
      
        var $payment_intent_id {
          value = $payload.data.object.payment_intent
        }
      
        db.add payments {
          data = {
            created_at              : "now"
            user_id                 : $user_id
            game_id                 : $game_id
            amount                  : $amount_total
            currency                : $payload.data.object.currency
            status                  : `"succeeded"`
            stripe_payment_intent_id: $payment_intent_id
          }
        } as $payment_record
      
        db.add game_pass {
          data = {
            created_at    : "now"
            purchase_date : "now"
            payment_status: `"succeeded"`
            user_id       : $user_id
            game_id       : $game_id
          }
        } as $game_pass_record
      
        // Fetch related records for aggregate updates
        db.get game {
          field_name = "id"
          field_value = $game_id
        } as $game_record
      
        db.get user {
          field_name = "id"
          field_value = $user_id
        } as $user_record
      
        // Calculate platform and prize pool splits
        var $platform_cut_percentage {
          value = 0.25
        }
      
        var $prize_pool_percentage {
          value = 0.75
        }
      
        var $platform_revenue_amount {
          value = $amount_total
            |multiply:$platform_cut_percentage
        }
      
        var $prize_pool_contribution {
          value = $amount_total|multiply:$prize_pool_percentage
        }
      
        // Determine how many winners to pay out (default 50) and the updated pool
        var $target_winners_count {
          value = $game_record.total_winners|first_notnull:50
        }
      
        var $new_prize_pool {
          value = $game_record.prize_pool|add:$prize_pool_contribution
        }
      
        var $winner_prize_value {
          value = $new_prize_pool / $target_winners_count
        }
      
        // Update aggregates on game and user
        db.edit game {
          field_name = "id"
          field_value = $game_id
          data = {
            total_revenue: $game_record.total_revenue|add:$amount_total
            prize_pool   : $new_prize_pool
            total_players: $game_record.total_players|add:1
            total_winners: $target_winners_count
            winner_prize : $winner_prize_value
          }
        } as $updated_game_record
      
        db.edit user {
          field_name = "id"
          field_value = $user_id
          data = {total_games_played: $user_record.total_games_played|add:1}
        } as $updated_user_record
      
        // Record platform revenue
        db.add platform_revenue {
          data = {
            created_at: "now"
            game_id   : $game_id
            amount    : $platform_revenue_amount
            source    : `"game_pass_purchase"`
          }
        } as $platform_revenue_record
      
        // Log the event
        db.add game_log {
          data = {
            created_at  : "now"
            event_type  : `"game_pass_purchased"`
            game_id     : $game_id
            status      : `"success"`
            data_payload: {
            user_id                 : $user_id
            game_id                 : $game_id
            amount                  : $amount_total
            game_pass_id            : $game_pass_record.id
            payment_id              : $payment_record.id
            stripe_payment_intent_id: $payment_intent_id
          }
          }
        } as $game_log_record
      
        api.request {
          url = "https://xjis-hj9i-gafl.n7e.xano.io/api:8plt-Tpu/grant_retry_access"
          method = "POST"
          params = {
            referred_user_id: $payload.data.object.metadata.user_id
            game_id         : $game_id
          }
        } as $grant_retry_response
      
        return {
          value = `Payment recorded successfully and game pass issued.`
        }
      }
    
      elseif ($payload.type == `checkout.session.failed` || $payload.type == `payment_intent.payment_failed`) {
        db.add payments {
          data = {
            created_at              : "now"
            user_id                 : $payload.data.object.client_reference_id
            game_id                 : $payload.data.object.metadata.game_id
            amount                  : $payload.data.object.amount_total / 100
            currency                : $payload.data.object.currency
            status                  : `"failed"`
            stripe_payment_intent_id: $payload.data.object.payment_intent
          }
        } as $failed_payment_record
      
        db.add game_pass {
          data = {
            created_at    : "now"
            purchase_date : "now"
            payment_status: `"failed"`
            user_id       : $payload.data.object.client_reference_id
            game_id       : $payload.data.object.metadata.game_id
          }
        } as $failed_game_pass_record
      
        return {
          value = `Payment failed and game pass status updated.`
        }
      }
    
      else {
        return {
          value = `Event type not handled: ` ~ $payload.type
        }
      }
    }
  }

  response = {status: "success"}
  tags = ["payment"]
}