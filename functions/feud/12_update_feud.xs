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
      }
    } as $updated

    // Recompute seller net revenue (94% of feud revenue_usd across all feuds)
    db.list feud {
      filter = {seller_user_id: $input.seller_user_id}
      per_page = 200
    } as $seller_feuds

    var $net_revenue {
      value = 0
    }
    var $total_players {
      value = 0
    }

    foreach $seller_feuds as $row {
      var.update $net_revenue {
        value = $net_revenue + (($row.revenue_usd ?: 0) * 0.94)
      }
      var.update $total_players {
        value = $total_players + ($row.players_count ?: 0)
      }
    }

    db.update user {
      field_name  = "id"
      field_value = $input.seller_user_id
      data = {
        total_revenue_usd: $net_revenue
        total_players    : $total_players
      }
    }
  }

  response = $updated
}
