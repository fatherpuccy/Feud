// Winner opens a dispute before payout release
query "open-dispute" verb=POST {
  api_group = "Orders"

  input {
    text token? filters=trim
    int order_id?
    text reason filters=trim|min:3|max:100
    text message? filters=trim|max:1000
  }

  stack {
    // 1) Validate we have either token or order_id
    var $has_token {
      value = ($input.token != null && $input.token != "")
    }
  
    var $has_order_id {
      value = ($input.order_id != null)
    }
  
    precondition ($has_token || $has_order_id) {
      error_type = "badrequest"
      error = "Provide either token or order_id."
    }
  
    // 2) Load order (token takes precedence)
    conditional {
      if ($has_token) {
        db.query feud_order {
          where = $db.feud_order.confirm_token == $input.token
          return = {type: "single"}
        } as $order
      }
    
      else {
        db.get feud_order {
          field_name = "id"
          field_value = $input.order_id
        } as $order
      }
    }
  
    precondition ($order != null) {
      error_type = "notfound"
      error = "Order not found."
    }
  
    // 3) Token expiry check (only if token was used OR if you want to always enforce it)
    // We'll always enforce expiry based on the order's stored token expiry.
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
  
    // 4) Business checks
    precondition ($order.confirmed_at == null) {
      error_type = "badrequest"
      error = "Order already confirmed; disputes must be raised earlier."
    }
  
    precondition ($order.dispute_opened_at == null) {
      error_type = "badrequest"
      error = "Dispute already opened for this order."
    }
  
    // 5) Update order as disputed
    var $now_ts {
      value = $now_ms|to_timestamp
    }
  
    db.edit feud_order {
      field_name = "id"
      field_value = $order.id
      data = {
        dispute_opened_at: $now_ts
        dispute_reason   : $input.reason
        dispute_message  : $input.message
        status           : "disputed"
        payout_status    : "held"
        updated_at       : $now_ts
      }
    } as $updated
  
    // 6) Response (camelCase keys)
    var $out {
      value = {
        success: true
        data   : {
          orderId        : $updated.id
          feudId         : $updated.feud_id
          status         : $updated.status
          disputeOpenedAt: $updated.dispute_opened_at
          message        : "Dispute opened successfully."
        }
        error  : null
      }
    }
  }

  response = $out
  tags = ["orders"]
}