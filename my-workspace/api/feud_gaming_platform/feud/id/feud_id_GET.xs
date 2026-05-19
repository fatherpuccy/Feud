// Get feud by id (dedicated id route to avoid slug conflicts)
query "feud/id/{feud_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
  }

  stack {
    db.query feud {
      join = {
        game_library: {
          table: "game_library"
          where: $db.feud.game_id == $db.game_library.id
        }
        user        : {table: "user", where: $db.feud.user_id == $db.user.id}
      }
    
      where = $db.feud.id == $input.feud_id && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed")
      return = {type: "single"}
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  
    db.query feud_player {
      where = $db.feud_player.feud_id == $feud.id
      return = {type: "count"}
    } as $registered_player_count
  
    db.query feud_attempt {
      where = $db.feud_attempt.feud_id == $feud.id
      return = {type: "count"}
    } as $recorded_attempt_count

    // Build stable public seller payload for host display
    var $seller_public {
      value = {
        id             : $feud.user_id
        username       : $feud.user.username
        profile_picture: $feud.user.profile_picture
        cover_picture  : $feud.user.cover_picture
        about_me       : $feud.user.about_me
      }
    }

    try_catch {
      try {
        db.get user {
          field_name  = "id"
          field_value = $feud.user_id
          output      = ["id", "username", "profile_picture", "cover_picture", "about_me"]
        } as $seller_public_row

        conditional {
          if ($seller_public_row != null) {
            var.update $seller_public {
              value = $seller_public_row
            }
          }
        }
      }

      catch {
        // Keep join-based fallback payload.
      }
    }

    // Derive is_free from entry_fee_amount so feuds created as free are always
    // treated as free even if the column was reset to the default (false).
    // Paid feuds (entry_fee_amount > 0) keep is_free=false.
    var $is_free_effective {
      value = $feud.is_free == true || $feud.entry_fee_amount == null || $feud.entry_fee_amount == 0
    }
  }

  response = $feud
    |set:"players_count":$registered_player_count
    |set:"attempts_count":$recorded_attempt_count
    |set:"has_recorded_attempts":$recorded_attempt_count > 0
    |set:"seller_public":$seller_public
    |set:"is_free":$is_free_effective
  guid = "MrgNsU4osApbBvXcVt66YTOAWlM"
}