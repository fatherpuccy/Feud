// Update a feud listing and recompute the 24 hour window
function "feud/update_feud" {
  input {
    // Feud id to update
    int feud_id
  
    // User id of the user updating the feud
    int user_id
  
    // Item title for the feud listing
    text title? filters=trim
  
    // Item description for the feud listing
    text description? filters=trim
  
    // Optional list of item media attachments
    attachment[] item_media?
  
    // Optional item specifics as JSON (label/value pairs)
    json item_specifics?
  
    // Selected game id from the game library
    int game_id?
  
    // End time for the feud
    timestamp end_time?
  
    // Entry fee in USD (max $20)
    decimal entry_fee_usd? filters=min:0|max:20
  
    // Optional status override
    enum status? {
      values = [
        "draft"
        "active"
        "ended"
        "pending_confirmation"
        "completed"
        "cancelled"
        "disputed"
        "refunded"
      ]
    
    }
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
  
    var $next_title {
      value = $feud.title
    }
  
    conditional {
      if ($input.title != null && $input.title != "") {
        var.update $next_title {
          value = $input.title
        }
      }
    }
  
    var $next_description {
      value = $feud.description
    }
  
    conditional {
      if ($input.description != null && $input.description != "") {
        var.update $next_description {
          value = $input.description
        }
      }
    }
  
    var $next_item_media {
      value = $feud.item_media
    }
  
    conditional {
      if ($input.item_media != null) {
        var.update $next_item_media {
          value = $input.item_media
        }
      }
    }
  
    var $next_item_specifics {
      value = $feud.item_specifics
    }
  
    conditional {
      if ($input.item_specifics != null) {
        var.update $next_item_specifics {
          value = $input.item_specifics
        }
      }
    }
  
    var $next_game_id {
      value = $feud.game_id
    }
  
    conditional {
      if ($input.game_id != null) {
        var.update $next_game_id {
          value = $input.game_id
        }
      }
    }
  
    var $next_end_time {
      value = $feud.end_time
    }
  
    conditional {
      if ($input.end_time != null) {
        var.update $next_end_time {
          value = $input.end_time
        }
      }
    }
  
    var $next_entry_fee_usd {
      value = $feud.entry_fee_usd
    }
  
    conditional {
      if ($input.entry_fee_usd != null) {
        var.update $next_entry_fee_usd {
          value = $input.entry_fee_usd
        }
      }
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
      value = "now"|to_ms
    }
  
    var $end_ms {
      value = $next_end_time|to_ms
    }
  
    precondition ($end_ms != null) {
      error_type = "inputerror"
      error = "Invalid end time"
    }
  
    var $status {
      value = $feud.status
    }
  
    var $slug {
      value = $feud.slug
    }
  
    conditional {
      if ($next_title != $feud.title || $slug == null || $slug == "") {
        var.update $slug {
          value = $next_title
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
      if ($input.status != null) {
        var.update $status {
          value = $input.status
        }
      }
    }
  
    conditional {
      if ($input.status == null && $end_ms <= $now_ms) {
        var.update $status {
          value = "ended"
        }
      }
    }
  
    db.edit feud {
      field_name = "id"
      field_value = $input.feud_id
      data = {
        title         : $next_title
        description   : $next_description
        item_specifics: $next_item_specifics
        item_media    : $next_item_media
        game_id       : $next_game_id
        start_time    : $feud.start_time
        end_time      : $next_end_time
        status        : $status
        entry_fee_usd : $next_entry_fee_usd
        slug          : $slug
      }
    } as $updated
  }

  response = $updated
}