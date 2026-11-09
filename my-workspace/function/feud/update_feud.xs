// Update a feud listing while enforcing the original 30 day max duration
function "feud/update_feud" {
  input {
    int feud_id
    int user_id
    text title? filters=trim
    text description? filters=trim
    attachment[]? item_media?
    json item_specifics?
  
    // Replaces the prize's "Includes" list when sent; left alone when omitted.
    json prize_includes?
  
    // Replaces every place's "Includes" list (1st first) when sent; left alone
    // when omitted.
    json prize_includes_by_place?
  
    // Replaces the countries the feud is open to when sent ([] opens it
    // everywhere); left alone when omitted.
    json allowed_countries?
  
    int game_id?
    timestamp end_time?
    enum status? {
      values = ["active", "completed", "cancelled"]
    }
  
    // Scheduled deletion timestamp
    timestamp delete_at?
  
    // Whether this feud is private (not listed on the Marketplace)
    bool is_private?
  
    // How many top players win this feud.
    // No min:1 filter: an omitted int arrives as 0, and min:1 would reject
    // every caller that leaves it out (the edit form always does, since the
    // count is locked once a feud exists). "Not supplied" is handled below.
    int winners_count? filters=max:10
  }

  stack {
    // An omitted json input arrives as {}, not null, so "was it sent" is
    // asked of utils/json_input_sent instead of checked with != null.
    // Otherwise saving one field wipes the others.
    function.run "utils/json_input_sent" {
      input = {value: $input.prize_includes}
    } as $prize_includes_sent
    
    function.run "utils/json_input_sent" {
      input = {value: $input.item_specifics}
    } as $item_specifics_sent
    
    function.run "utils/json_input_sent" {
      input = {value: $input.prize_includes_by_place}
    } as $prize_includes_by_place_sent
    
    function.run "utils/json_input_sent" {
      input = {value: $input.allowed_countries}
    } as $allowed_countries_sent
    
    var $feud_id {
      value = $input.feud_id|to_int
    }
  
    var $user_id {
      value = $input.user_id|to_int
    }
  
    db.get feud {
      field_name = "id"
      field_value = $feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }
  
    precondition ($feud.user_id == $user_id) {
      error_type = "inputerror"
      error = "Not authorized to edit this feud"
    }
  
    var $start_ms {
      value = $feud.start_time|to_ms
    }
  
    precondition ($start_ms != null) {
      error_type = "inputerror"
      error = "Invalid feud start time"
    }
  
    var $max_end_ms {
      value = $start_ms + 5184000000
    }
  
    var $next_title {
      value = $feud.title
    }
  
    var $next_description {
      value = $feud.description
    }
  
    var $next_item_media {
      value = $feud.item_media
    }
  
    var $next_item_specifics {
      value = $feud.item_specifics
    }
  
    var $next_prize_includes {
      value = $feud.prize_includes
    }
  
    conditional {
      if ($prize_includes_sent.sent) {
        function.run "feud/clean_prize_includes" {
          input = {entries: $input.prize_includes}
        } as $cleaned_includes
      
        var.update $next_prize_includes {
          value = $cleaned_includes
        }
      }
    }
  
    var $next_game_id {
      value = $feud.game_id
    }
  
    var $next_end_time {
      value = $feud.end_time
    }
  
    conditional {
      if ($input.title != null && $input.title != "") {
        var.update $next_title {
          value = $input.title
        }
      }
    }
  
    conditional {
      if ($input.description != null && $input.description != "") {
        var.update $next_description {
          value = $input.description
        }
      }
    }
  
    // NOTE: Avoid foreach here (VS Code linter/parser issue). Store as-is.
    conditional {
      if ($input.item_media != null) {
        var.update $next_item_media {
          value = $input.item_media
        }
      }
    }
  
    conditional {
      if ($item_specifics_sent.sent) {
        var.update $next_item_specifics {
          value = $input.item_specifics
        }
      }
    }
  
    conditional {
      if ($input.game_id != null) {
        var.update $next_game_id {
          value = $input.game_id|to_int
        }
      }
    }
  
    conditional {
      if ($input.end_time != null) {
        var.update $next_end_time {
          value = $input.end_time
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
      value = "now"|to_timestamp|to_ms
    }
  
    var $end_ms {
      value = $next_end_time|to_ms
    }
  
    precondition ($end_ms != null) {
      error_type = "inputerror"
      error = "Invalid end time"
    }
  
    conditional {
      if ($input.end_time != null) {
        precondition ($end_ms != null && $end_ms <= $max_end_ms) {
          error_type = "inputerror"
          error = "End time cannot exceed 60 days from start time"
        }
      }
    }
  
    var $status {
      value = $feud.status
    }
  
    var $slug {
      value = $feud.slug
    }
  
    conditional {
      if ($slug == null || $slug == "") {
        function.run "feud/generate_slug" as $slug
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
          value = "completed"
        }
      }
    }
  
    var $next_delete_at {
      value = $feud.delete_at
    }
  
    conditional {
      if ($input.delete_at != null) {
        var.update $next_delete_at {
          value = $input.delete_at
        }
      }
    }
  
    var $next_is_private {
      value = $feud.is_private|first_notnull:false
    }
  
    conditional {
      if ($input.is_private || $input.is_private == false) {
        var.update $next_is_private {
          value = $input.is_private
        }
      }
    }
  
    var $next_winners_count {
      value = ($feud.winners_count|first_notnull:1)|to_int
    }
  
    conditional {
      if ($input.winners_count >= 1) {
        var.update $next_winners_count {
          value = $input.winners_count|to_int
        }
      }
    }
  
    var $next_prize_includes_by_place {
      value = $feud.prize_includes_by_place
    }
  
    conditional {
      if ($prize_includes_by_place_sent.sent) {
        // One list per winning place, trimmed to the final number of winners.
        function.run "feud/clean_prize_includes_by_place" {
          input = {
            places       : $input.prize_includes_by_place
            winners_count: $next_winners_count
          }
        } as $cleaned_by_place
      
        var.update $next_prize_includes_by_place {
          value = $cleaned_by_place
        }
      }
    }
  
    var $next_allowed_countries {
      value = $feud.allowed_countries
    }
  
    conditional {
      if ($allowed_countries_sent.sent) {
        function.run "feud/clean_allowed_countries" {
          input = {countries: $input.allowed_countries}
        } as $cleaned_countries
      
        var.update $next_allowed_countries {
          value = $cleaned_countries
        }
      }
    }
  
    db.edit feud {
      field_name = "id"
      field_value = $feud_id
      data = {
        title                  : $next_title
        description            : $next_description
        item_specifics         : $next_item_specifics
        prize_includes         : $next_prize_includes
        prize_includes_by_place: $next_prize_includes_by_place
        allowed_countries      : $next_allowed_countries
        item_media             : $next_item_media
        game_id                : $next_game_id
        start_time             : $feud.start_time
        end_time               : $next_end_time
        status                 : $status
        slug                   : $slug
        delete_at              : $next_delete_at
        is_private             : $next_is_private
        winners_count          : $next_winners_count
      }
    } as $updated
  }

  response = $updated
  guid = "Hv78BrvJOYsUKvxAdtcPcCEJ59w"
}