// Update a feud listing and recompute seller stats
function "feud/update_feud" {
  input {
    // Feud id to update
    int feud_id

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
    // Require auth
    precondition ($auth.id != null) {
      error_type = "autherror"
      error = "Authentication required"
    }

    var $seller_id { value = $auth.id }

    // Get feud
    db.get feud {
      field_name  = "id"
      field_value = $input.feud_id
    } as $feud

    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }

    // Must own this feud
    precondition ($feud.seller_user_id == $seller_id) {
      error_type = "inputerror"
      error = "Not authorized to edit this feud"
    }

    // Validate seller exists (optional, but keeps your pattern)
    db.get user {
      field_name  = "id"
      field_value = $seller_id
    } as $seller

    precondition ($seller != null) {
      error_type = "inputerror"
      error = "Seller not found"
    }

    // Validate game exists + active
    db.get game_library {
      field_name  = "id"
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

    // Time checks
    var $now_ts { value = "now"|to_timestamp }
    var $now_ms { value = $now_ts|to_ms }
    var $end_ms { value = $input.end_time|to_ms }

    precondition ($end_ms != null) {
      error_type = "inputerror"
      error = "Invalid end time"
    }

    var $status { value = "active" }

    conditional {
      if ($end_ms <= $now_ms) {
        var.update $status { value = "ended" }
      }
    }

    // Update feud
    db.edit feud {
      field_name  = "id"
      field_value = $input.feud_id
      data = {
        title          : $input.title
        description    : $input.description
        item_specifics : $input.item_specifics
        item_media     : $input.item_media
        game_id        : $input.game_id
        start_time     : $feud.start_time
        end_time       : $input.end_time
        status         : $status
        entry_fee_usd  : $input.entry_fee_usd
      }
    } as $updated

    // Recompute seller net revenue (94% of feud revenue_usd across all feuds)
    db.query feud {
      where = $db.feud.seller_user_id == $seller_id
      return = { type: "list" }
    } as $seller_feuds

    var $net_revenue { value = 0 }
    var $total_players { value = 0 }

    foreach ($seller_feuds) {
      each as $row {
        var.update $net_revenue {
          value = $net_revenue + (($row.revenue_usd ?: 0) * 0.94)
        }
        var.update $total_players {
          value = $total_players + ($row.players_count ?: 0)
        }
      }
    }

    // Save aggregated stats on seller
    db.edit user {
      field_name  = "id"
      field_value = $seller_id
      data = {
        total_revenue_usd: $net_revenue
        total_players    : $total_players
      }
    }
  }

  response = $updated
}
