// Update a feud listing and recompute the 24 hour window
function "feud/update_feud" {
  input {
    // Feud id to update
    int feud_id
  
    // User id of the seller updating the feud
    int seller_user_id
  
    // Item title for the feud listing
    text title filters=trim|min:1
  
    // Item description for the feud listing
    text description filters=trim|min:1
  
    // Optional list of item media attachments
    attachment[] item_media?
  
    // Optional item specifics as JSON (label/value pairs)
    json item_specifics?
  
    // Selected game id from the game library
    int game_id
  
    // Start time for the feud
    timestamp start_time
  
    // Entry fee in USD (max $20)
    decimal entry_fee_usd filters=min:0|max:20
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }
  
    precondition ($feud.seller_user_id == $input.seller_user_id) {
      error_type = "inputerror"
      error = "Not authorized to edit this feud"
    }
  
    db.get user {
      field_name = "id"
      field_value = $input.seller_user_id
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
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $start_ms {
      value = $input.start_time|to_ms
    }
  
    precondition ($start_ms != null) {
      error_type = "inputerror"
      error = "Invalid start time"
    }
  
    var $end_time {
      value = $input.start_time|add_secs_to_timestamp:86400
    }
  
    var $status {
      value = "scheduled"
    }
  
    conditional {
      if ($start_ms <= $now_ms) {
        var.update $status {
          value = "active"
        }
      }
    }
  
    db.edit feud {
      field_name = "id"
      field_value = $input.feud_id
      data = {
        title         : $input.title
        description   : $input.description
        item_specifics: $input.item_specifics
        item_media    : $input.item_media
        game_id       : $input.game_id
        start_time    : $input.start_time
        end_time      : $end_time
        status        : $status
        entry_fee_usd : $input.entry_fee_usd
      }
    } as $updated
  }

  response = $updated
}