// Get feud by slug or id
query "feud/{feud_ref}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud_base
  
    db.query feud {
      join = {
        game_library      : {
          table: "game_library"
          where: $db.feud.game_id == $db.game_library.id
        }
        user              : {table: "user", where: $db.feud.user_id == $db.user.id}
        winner_feud_player: {
          table: "feud_player"
          type : "left"
          where: $db.feud.winner_feud_player_id == $db.winner_feud_player.id
        }
      }
    
      where = $db.feud.id == $feud_base.id
      return = {type: "single"}
    } as $feud
  
    db.query feud_player {
      where = $db.feud_player.feud_id == $feud.id
      return = {type: "count"}
    } as $registered_player_count
  
    // Stable public seller payload for feud host display.
    var $seller_public {
      value = {
        id             : $feud.user_id
        username       : $feud.user.username
        profile_picture: $feud.user.profile_picture
        cover_picture  : $feud.user.cover_picture
        about_me       : $feud.user.about_me
        social_links   : $feud.user.social_links ?? null
      }
    }
  
    // Read directly from user with explicit output fields to avoid auth-dependent joins.
    try_catch {
      try {
        db.get user {
          field_name = "id"
          field_value = $feud.user_id
          output = ["id", "username", "profile_picture", "cover_picture", "about_me", "social_links"]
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
  
    // Build winner summary when a winner is recorded
    var $winner_summary {
      value = null
    }
  
    conditional {
      if ($feud.winner_feud_player_id != null) {
        db.get feud_player {
          field_name = "id"
          field_value = $feud.winner_feud_player_id
        } as $winner_player_record
      
        var.update $winner_summary {
          value = {
            username    : $winner_player_record.username
            full_name   : $winner_player_record.full_name
            best_time_ms: $feud.winner_time_ms
          }
        }
      }
    }
  
    // Derive is_free from entry_fee_amount so feuds created as free are always
    // treated as free even if the column was reset to the default (false).
    // Paid feuds (entry_fee_amount > 0) keep is_free=false.
    var $is_free_effective {
      value = $feud.is_free == true || $feud.entry_fee_amount == null || $feud.entry_fee_amount == 0
    }
  
    // Whether the visitor's country may open this feud. The page shows a
    // "not available in your country" screen when it can't; registration
    // checks the same thing server side.
    function.run "geo/viewer_country" as $viewer
  
    function.run "geo/feud_visible" {
      input = {
        allowed_countries: $feud.allowed_countries
        country          : $viewer.country
      }
    } as $geo_check
  }

  response = $feud
    |set:"players_count":$registered_player_count
    |set:"seller_public":$seller_public
    |set:"winner_summary":$winner_summary
    |set:"is_free":$is_free_effective
    |set:"geo_allowed":$geo_check.visible
    |set:"viewer_country":$viewer.country
  guid = "C4rMEpKB0Wt4vqMNRleecXz8elM"
}