// Fetch order summary by confirmation token (winner-facing)
query "confirm-receipt" verb=GET {
  api_group = "Orders"

  input {
    text token filters=trim|min:8
  }

  stack {
    db.query feud_order {
      where = $db.feud_order.confirm_token == $input.token
      return = {type: "single"}
    } as $order
  
    precondition ($order != null) {
      error_type = "notfound"
      error = "Invalid token."
    }
  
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
  
    var $out {
      value = {
        success: true
        data   : {
          orderId        : $order.id
          feudId         : $order.feud_id
          trackingNumber : $order.tracking_number
          carrier        : $order.carrier
          winnerFeudPlayerId   : $order.winner_feud_player_id
          status         : $order.status
          message        : "Confirm receipt to release the payout or open a dispute if there is an issue."
        }
        error  : null
      }
    }
  }

  response = $out
  tags = ["orders"]
  guid = "Zk-2gm8aQjSWKLbRZ4KR7qOKK-I"
}