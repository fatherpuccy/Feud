// Winner confirms receipt by token
query "confirm-receipt" verb=POST {
  api_group = "Orders"

  input {
    text token filters=trim|min:8
    text full_name filters=trim|min:2
  }

  stack {
    // 1) Find order by token
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:confirm_tok:" + ($input.token|first_notnull:"")
        max_requests  : 1
        window_seconds: 60
      }
    } as $rl
  
    db.query feud_order {
      where = $db.feud_order.confirm_token == $input.token
      return = {type: "single"}
    } as $order
  
    precondition ($order != null) {
      error_type = "notfound"
      error = "Invalid token."
    }
  
    // 2) Token expiry
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $exp_ms {
      value = $order.confirm_token_expires_at|to_ms
    }
  
    precondition ($now_ms <= $exp_ms) {
      error_type = "badrequest"
      error = "Token expired."
    }
  
    // 3) Business rules
    precondition ($order.status == "awaiting_confirmation") {
      error_type = "badrequest"
      error = "Order is not awaiting confirmation."
    }
  
    precondition ($order.confirmed_at == null) {
      error_type = "badrequest"
      error = "Order already confirmed."
    }
  
    precondition ($order.dispute_opened_at == null) {
      error_type = "badrequest"
      error = "Order is currently in dispute."
    }
  
    // 4) Capture IP optional fallback with no request object in this runtime
    var $ip_clean {
      value = null
    }
  
    // 5) Confirm feud completion (validates winner by feud_player id)
    // Wrapped in a transaction: the function's idempotency check + payout + order update are atomic
    db.transaction {
      stack {
        function.run "feud/confirm_receipt" {
          input = {
            feud_id              : $order.feud_id
            winner_feud_player_id: $order.winner_feud_player_id
          }
        } as $feud_confirmation
      
        // 6) Extract payout provider details for order tracking
        var $payout_order_id {
          value = $feud_confirmation.payout.provider_order_id|first_notnull:""
        }
      
        var $payout_transaction_id {
          value = $feud_confirmation.payout.provider_transaction_id|first_notnull:""
        }
      
        // 7) Update order (confirmation + payout tracking)
        db.edit feud_order {
          field_name = "id"
          field_value = $order.id
          data = {
            confirmed_at           : $now_ms|to_timestamp
            confirmed_full_name    : $input.full_name
            confirmation_ip        : $ip_clean
            status                 : "released"
            payout_status          : "released"
            provider_order_id      : $payout_order_id
            provider_transaction_id: $payout_transaction_id
            updated_at             : $now_ms|to_timestamp
          }
        } as $updated
      }
    }
  
    // 8) Response (camelCase keys only)
    var $out {
      value = {
        success: true
        data   : {
          orderId      : $updated.id
          feudId       : $updated.feud_id
          feudStatus   : $feud_confirmation.feud.status
          status       : $updated.status
          payoutStatus : $updated.payout_status
          confirmedAt  : $updated.confirmed_at
          message      : "Receipt confirmed and payout released successfully."
        }
        error  : null
      }
    }
  
    function.run "utils/log_audit_event" {
      input = {
        endpoint    : "confirm-receipt"
        feud_id     : $order.feud_id
        action      : "receipt_confirmed"
        before_state: {order_status: $order.status}
        after_state : {order_status: "released", payout_status: "released"}
      }
    } as $__
  }

  response = $out
  tags = ["orders"]
  guid = "nsEOJ7GgV7X5rLkGptlo7pXWKTk"
}