// Update a feud listing while enforcing the original 30 day max duration
function "feud/update_feud" {
  input {
    int feud_id
    int user_id
    text title? filters=trim
    text description? filters=trim
    attachment[] item_media?
    json item_specifics?
    int game_id?
    timestamp end_time?
    decimal entry_fee_amount? filters=min:0
    text entry_fee_currency? filters=trim
    enum status? {
      values = ["active", "completed", "cancelled"]
    }
  
    // Scheduled deletion timestamp
    timestamp delete_at?

    // Whether this feud is private (not listed on the Marketplace)
    bool is_private?
  }

  stack {
    var $feud_id {
      value = $input.feud_id|to_int
    }
  
    var $user_id {
      value = $input.user_id|to_int
    }
  
    db.get feud {
      field_name = "id"
      field_value = $feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }
  
    precondition ($feud.user_id == $user_id) {
      error_type = "inputerror"
      error = "Not authorized to edit this feud"
    }
  
    var $start_ms {
      value = $feud.start_time|to_ms
    }
  
    precondition ($start_ms != null) {
      error_type = "inputerror"
      error = "Invalid feud start time"
    }
  
    var $max_end_ms {
      value = $start_ms + 5184000000
    }
  
    var $next_title {
      value = $feud.title
    }
  
    var $next_description {
      value = $feud.description
    }
  
    var $next_item_media {
      value = $feud.item_media
    }
  
    var $next_item_specifics {
      value = $feud.item_specifics
    }
  
    var $next_game_id {
      value = $feud.game_id
    }
  
    var $next_end_time {
      value = $feud.end_time
    }
  
    var $next_entry_fee_amount {
      value = $feud.entry_fee_amount
    }
  
    var $next_entry_fee_currency {
      value = $feud.entry_fee_currency|first_notnull:"usd"
    }
  
    conditional {
      if ($input.title != null && $input.title != "") {
        var.update $next_title {
          value = $input.title
        }
      }
    }
  
    conditional {
      if ($input.description != null && $input.description != "") {
        var.update $next_description {
          value = $input.description
        }
      }
    }
  
    // NOTE: Avoid foreach here (VS Code linter/parser issue). Store as-is.
    conditional {
      if ($input.item_media != null) {
        var.update $next_item_media {
          value = $input.item_media
        }
      }
    }
  
    conditional {
      if ($input.item_specifics != null) {
        var.update $next_item_specifics {
          value = $input.item_specifics
        }
      }
    }
  
    conditional {
      if ($input.game_id != null) {
        var.update $next_game_id {
          value = $input.game_id|to_int
        }
      }
    }
  
    conditional {
      if ($input.end_time != null) {
        var.update $next_end_time {
          value = $input.end_time
        }
      }
    }
  
    conditional {
      if ($input.entry_fee_amount != null) {
        var.update $next_entry_fee_amount {
          value = $input.entry_fee_amount|to_decimal
        }
      }
    }
  
    // If currency is being changed, ensure no payments exist
    var $payment_count {
      value = 0
    }
  
    db.query feud_payment {
      where = $db.feud_payment.feud_id == $feud.id
      return = {type: "count"}
    } as $payment_count
  
    conditional {
      if ($input.entry_fee_currency != null && $input.entry_fee_currency != "") {
        function.run "payment/normalize_currency" {
          input = {currency: $input.entry_fee_currency}
        } as $currency_info
      
        var $requested_currency {
          value = $currency_info.currency
        }
      
        conditional {
          if ($requested_currency != $next_entry_fee_currency) {
            precondition ($payment_count == 0) {
              error_type = "inputerror"
              error = "Currency cannot be changed after payments exist"
            }
          
            var.update $next_entry_fee_currency {
              value = $requested_currency
            }
          }
        }
      }
    }
  
    conditional {
      if ($feud.is_free != true) {
        precondition ($next_entry_fee_amount != null) {
          error_type = "inputerror"
          error = "Entry fee must be numeric"
        }

        function.run "payment/normalize_currency" {
          input = {currency: $next_entry_fee_currency}
        } as $next_currency_info

        var $next_entry_fee_amount_rounded {
          value = $next_entry_fee_amount|round:0
        }

        precondition ($next_currency_info.exponent != 0 || $next_entry_fee_amount == $next_entry_fee_amount_rounded) {
          error_type = "inputerror"
          error = "Entry fee must be a whole number for JPY"
        }
      }
    }
  
    db.get user {
      field_name = "id"
      field_value = $user_id
    } as $seller
  
    precondition ($seller != null) {
      error_type = "inputerror"
      error = "Seller not found"
    }
  
    precondition ($seller.moderation_status == null || $seller.moderation_status != "closed") {
      error_type = "accessdenied"
      error = "Seller account is closed"
    }
  
    db.get game_library {
      field_name = "id"
      field_value = $next_game_id
    } as $game
  
    precondition ($game != null) {
      error_type = "inputerror"
      error = "Game not found"
    }
  
    precondition ($game.status == "active") {
      error_type = "inputerror"
      error = "Game is inactive"
    }
  
    var $now_ms {
      value = "now"|to_timestamp|to_ms
    }
  
    var $end_ms {
      value = $next_end_time|to_ms
    }
  
    precondition ($end_ms != null) {
      error_type = "inputerror"
      error = "Invalid end time"
    }
  
    conditional {
      if ($input.end_time != null) {
        precondition ($end_ms != null && $end_ms <= $max_end_ms) {
          error_type = "inputerror"
          error = "End time cannot exceed 60 days from start time"
        }
      }
    }
  
    var $status {
      value = $feud.status
    }
  
    var $slug {
      value = $feud.slug
    }
  
    conditional {
      if ($slug == null || $slug == "") {
        function.run "feud/generate_slug" as $slug
      }
    }
  
    conditional {
      if ($input.status != null) {
        var.update $status {
          value = $input.status
        }
      }
    }
  
    conditional {
      if ($input.status == null && $end_ms <= $now_ms) {
        var.update $status {
          value = "completed"
        }
      }
    }
  
    var $next_delete_at {
      value = $feud.delete_at
    }
  
    conditional {
      if ($input.delete_at != null) {
        var.update $next_delete_at {
          value = $input.delete_at
        }
      }
    }

    var $next_is_private {
      value = $feud.is_private|first_notnull:false
    }

    conditional {
      if ($input.is_private == true || $input.is_private == false) {
        var.update $next_is_private {
          value = $input.is_private
        }
      }
    }

    db.edit feud {
      field_name = "id"
      field_value = $feud_id
      data = {
        title             : $next_title
        description       : $next_description
        item_specifics    : $next_item_specifics
        item_media        : $next_item_media
        game_id           : $next_game_id
        start_time        : $feud.start_time
        end_time          : $next_end_time
        status            : $status
        entry_fee_amount  : $next_entry_fee_amount
        entry_fee_currency: $next_entry_fee_currency
        slug              : $slug
        delete_at         : $next_delete_at
        is_private        : $next_is_private
      }
    } as $updated
  }

  response = $updated
  guid = "PV5SJHlZcXvYyWlbOOYPfteywSg"
}