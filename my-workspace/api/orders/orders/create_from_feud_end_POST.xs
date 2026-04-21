// Create a feud_order when a feud closes and a winner is determined
// IMPORTANT DATA MODEL NOTE:
// - "user" table = sellers/creators ONLY
// - "feud_player" table = participants/players (including winners); pull winner contact data from here
query "orders/create_from_feud_end" verb=POST {
  api_group = "Orders"
  auth = "user"

  input {
    int feud_id filters=min:1
  }

  stack {
    // 1) Fetch feud
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found."
    }
  
    // 2) Authorization: only seller (feud creator) allowed
    precondition ($feud.user_id == $auth.id) {
      error_type = "accessdenied"
      error = "Only the feud creator can create the order."
    }
  
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $seller
  
    precondition ($seller != null && ($seller.moderation_status == null || $seller.moderation_status != "closed")) {
      error_type = "accessdenied"
      error = "Seller account is closed."
    }
  
    var $seller_id {
      value = $feud.user_id
    }
  
    // 3) Resolve winner from winner table -> feud_player
    db.query winner {
      where = $db.winner.feud_id == $feud.id
      sort = {created_at: "desc"}
      return = {type: "single"}
    } as $winner_row
  
    precondition ($winner_row != null) {
      error_type = "badrequest"
      error = "Winner has not been recorded for this feud."
    }
  
    db.get feud_player {
      field_name = "id"
      field_value = $winner_row.feud_player_id
    } as $winner_player
  
    precondition ($winner_player != null) {
      error_type = "notfound"
      error = "Winner player record missing."
    }
  
    // 5) Prevent duplicates (one order per feud). If it already exists, reuse it instead of erroring.
    db.query feud_order {
      where = $db.feud_order.feud_id == $feud.id
      return = {type: "single"}
    } as $existing_order
  
    conditional {
      if ($existing_order != null) {
        var $out {
          value = {
            success: true
            data   : $existing_order
            reused : true
            error  : null
          }
        }
      
        return {
          value = $out
        }
      }
    }
  
    // 6) Generate confirm token
    function.run generate_confirm_token {
      input = {
        feud_id              : $feud.id
        winner_feud_player_id: $winner_player.id
      }
    } as $confirm_token
  
    // 7) Expires in 30 days using ms math
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $expires_ms {
      value = $now_ms + 2592000000
    }
  
    var $expires_at {
      value = $expires_ms|to_timestamp
    }
  
    // 8) Create order
    db.add feud_order {
      data = {
        feud_id                 : $feud.id
        seller_user_id          : $seller_id
        winner_feud_player_id   : $winner_player.id
        winner_email            : $winner_row.email|first_notnull:$winner_player.email
        confirm_token           : $confirm_token
        confirm_token_expires_at: $expires_at
        status                  : "awaiting_tracking"
        payout_status           : "held"
        emails_sent_count       : 0
        created_at              : "now"
        updated_at              : "now"
      }
    } as $order
  
    // 9) Set response object
    var $out {
      value = {
        success: true
        data   : $order
        reused : false
        error  : null
      }
    }
  
    function.run "utils/log_audit_event" {
      input = {
        user_id    : $auth.id
        endpoint   : "orders/create_from_feud_end"
        feud_id    : $feud.id
        action     : "order_created"
        after_state: {
        order_id             : $order.id
        winner_feud_player_id: $order.winner_feud_player_id
        payout_status        : $order.payout_status
      }
      }
    } as $__
  }

  response = $out
  tags = ["orders"]
  guid = "QR1T2iORDtooXTJOd4wKOqkE8NM"
}