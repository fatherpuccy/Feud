// Create a feud listing with a 24 hour window and default fees
function "feud/create_feud" {
  input {
    // User id of the seller creating the feud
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
        seller_user_id: $input.seller_user_id
        title         : $input.title
        description   : $input.description
        item_specifics: $input.item_specifics
        item_media    : $input.item_media
        game_id       : $input.game_id
        start_time    : $now_ts
        end_time      : $input.end_time
        status        : "active"
        entry_fee_usd : $input.entry_fee_usd
      }
    } as $feud

    // Increment seller's total feuds count
    db.update user {
      field_name  = "id"
      field_value = $input.seller_user_id
      data = {
        total_feuds: ($seller.total_feuds ?: 0) + 1
      }
    }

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

  response = $feud
}
