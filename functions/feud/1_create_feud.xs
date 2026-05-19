// Create a feud listing with a max 60 day duration and default fees
function "feud/create_feud" {
  input {
    int user_id
    text title filters=trim|min:1
    text description filters=trim|min:1
    attachment[] item_media?
    json item_specifics?
    int game_id
    timestamp end_time
    decimal entry_fee_amount? filters=min:0
    text entry_fee_currency? filters=trim
    bool is_free?=false
    bool is_private?=false
  }

  stack {
    var $user_id {
      value = $input.user_id|to_int
    }
  
    var $game_id {
      value = $input.game_id|to_int
    }
  
    var $entry_fee_amount {
      value = $input.entry_fee_amount|to_decimal
    }
  
    precondition ($user_id != null) {
      error_type = "inputerror"
      error = "User id must be numeric"
    }
  
    precondition ($game_id != null) {
      error_type = "inputerror"
      error = "Game id must be numeric"
    }
  
    precondition ($entry_fee_amount != null || $input.is_free == true) {
      error_type = "inputerror"
      error = "Entry fee must be numeric"
    }

    // Default currency to null; overridden below for paid feuds
    var $entry_fee_currency {
      value = null
    }

    conditional {
      if ($input.is_free != true) {
        function.run "payment/normalize_currency" {
          input = {currency: $input.entry_fee_currency}
        } as $currency_info

        var $entry_fee_currency {
          value = $currency_info.currency
        }

        var $entry_fee_amount_rounded {
          value = $entry_fee_amount|round:0
        }

        precondition ($currency_info.exponent != 0 || $entry_fee_amount == $entry_fee_amount_rounded) {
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
  
    // TEMP: Centrobill payout gate disabled for testing - provider migration in progress
    // precondition ($seller.centrobill_payout_status == "ready" && (($seller.centrobill_consumer_id|first_notnull:"")|trim) != "" && (($seller.centrobill_payment_account_id|first_notnull:"")|trim) != "") {
    //   error_type = "accessdenied"
    //   error = "Payout setup is required before publishing a feud."
    // }
  
    db.get game_library {
      field_name = "id"
      field_value = $game_id
    } as $game
  
    precondition ($game != null) {
      error_type = "inputerror"
      error = "Game not found"
    }
  
    precondition ($game.status == "active") {
      error_type = "inputerror"
      error = "Game is inactive"
    }
  
    var $now_ts {
      value = "now"|to_timestamp
    }
  
    var $now_ms {
      value = $now_ts|to_ms
    }
  
    var $max_end_ms {
      value = $now_ms + 5184000000
    }
  
    var $end_ms {
      value = $input.end_time|to_ms
    }
  
    precondition ($end_ms != null && $end_ms > $now_ms) {
      error_type = "inputerror"
      error = "Invalid end time"
    }
  
    precondition ($end_ms != null && $end_ms <= $max_end_ms) {
      error_type = "inputerror"
      error = "End time cannot exceed 60 days from start time"
    }
  
    function.run "feud/generate_slug" as $slug
    db.add feud {
      data = {
        user_id           : $user_id
        title             : $input.title
        description       : $input.description
        item_specifics    : $input.item_specifics
        item_media        : $input.item_media
        game_id           : $game_id
        start_time        : $now_ts
        end_time          : $input.end_time
        status            : "active"
        entry_fee_amount  : $entry_fee_amount
        entry_fee_currency: $entry_fee_currency
        is_free           : $input.is_free
        is_private        : $input.is_private
        slug              : $slug
      }
    } as $feud
  }

  response = $feud
  guid = "lODeKpmSEgVfh7GolTCpZDSyjxk"
}