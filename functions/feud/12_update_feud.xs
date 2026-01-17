// Update a feud listing and recompute the 24 hour window
function "feud/update_feud" {
  input {
    // Feud id to update
    int feud_id
  
    // User id of the user updating the feud
    int user_id
  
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
  
    // End time for the feud
    timestamp end_time
  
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
  
    precondition ($feud.user_id == $input.user_id) {
      error_type = "inputerror"
      error = "Not authorized to edit this feud"
    }
  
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
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $end_ms {
      value = $input.end_time|to_ms
    }
  
    precondition ($end_ms != null) {
      error_type = "inputerror"
      error = "Invalid end time"
    }
  
    var $status {
      value = "active"
    }
  
    var $slug {
      value = $feud.slug
    }
  
    conditional {
      if ($input.title != $feud.title || $slug == null || $slug == "") {
        var.update $slug {
          value = $input.title
        }
      
        db.query feud {
          where = $db.feud.slug == $slug && $db.feud.id != $feud.id
          return = {type: "single"}
        } as $slug_conflict
      
        conditional {
          if ($slug_conflict != null) {
            var.update $slug {
              value = $slug + "-" + $feud.id
            }
          }
        }
      }
    }
  
    conditional {
      if ($end_ms <= $now_ms) {
        var.update $status {
          value = "ended"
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
        start_time    : $feud.start_time
        end_time      : $input.end_time
        status        : $status
        entry_fee_usd : $input.entry_fee_usd
        slug          : $slug
      }
    } as $updated
  }

  response = $updated
}