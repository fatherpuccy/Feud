// Create a feud listing with a 24 hour window and default fees
function "feud/create_feud" {
  input {
    // User id of the user creating the feud
    int user_id
  
    // Item title for the feud listing
    text title filters=trim|min:1
  
    // Item description for the feud listing
    text description filters=trim|min:1
  
    // Optional list of item media attachments
    attachment[] item_media?
  
    // Optional item specifics as JSON (label/value pairs)
    json item_specifics?
    json appearance?
  
    // Selected game id from the game library
    int game_id
  
    // End time for the feud
    timestamp end_time
  
    // Entry fee in USD (max $20)
    decimal entry_fee_usd filters=min:0|max:20
  }

  stack {
    db.get user {
      field_name = "id"
      field_value = $input.user_id
    } as $seller
  
    precondition ($seller != null) {
      error_type = "inputerror"
      error = "Seller not found"
    }
  
    db.get game_library {
      field_name = "id"
      field_value = $input.game_id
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
  
    var $end_ms {
      value = $input.end_time|to_ms
    }
  
    precondition ($end_ms != null && $end_ms > $now_ms) {
      error_type = "inputerror"
      error = "Invalid end time"
    }
  
    db.add feud {
      data = {
        user_id       : $input.user_id
        title         : $input.title
        description   : $input.description
        item_specifics: $input.item_specifics
        appearance    : $input.appearance
        item_media    : $input.item_media
        game_id       : $input.game_id
        start_time    : $now_ts
        end_time      : $input.end_time
        status        : "active"
        entry_fee_usd : $input.entry_fee_usd
      }
    } as $feud
  }

  response = $feud
}