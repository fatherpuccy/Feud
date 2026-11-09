// Create a feud listing with a max 60 day duration and default fees
function "feud/create_feud" {
  input {
    int user_id
    text title filters=trim|min:1
    text description filters=trim|min:1
    attachment[]? item_media?
    json item_specifics?
  
    // What the prize includes, one entry per item. With several winners this
    // is what 1st place gets; prize_includes_by_place holds every place.
    json prize_includes?
  
    // What each winning place gets: one "Includes" list per place, 1st first.
    json prize_includes_by_place?

    // Countries the feud is open to (ISO codes); empty means everywhere.
    json allowed_countries?

    int game_id
    timestamp end_time
    bool is_private?
    int winners_count?=1 filters=min:1|max:10
  }

  stack {
    var $user_id {
      value = $input.user_id|to_int
    }
  
    var $game_id {
      value = $input.game_id|to_int
    }
  
    precondition ($user_id != null) {
      error_type = "inputerror"
      error = "User id must be numeric"
    }
  
    precondition ($game_id != null) {
      error_type = "inputerror"
      error = "Game id must be numeric"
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
  
    // TEMP: Centrobill payout gate disabled for testing - provider migration in progress
    // precondition ($seller.centrobill_payout_status == "ready" && (($seller.centrobill_consumer_id|first_notnull:"")|trim) != "" && (($seller.centrobill_payment_account_id|first_notnull:"")|trim) != "") {
    //   error_type = "accessdenied"
    //   error = "Payout setup is required before publishing a feud."
    // }
  
    db.get game_library {
      field_name = "id"
      field_value = $game_id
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
  
    var $max_end_ms {
      value = $now_ms + 5184000000
    }
  
    var $end_ms {
      value = $input.end_time|to_ms
    }
  
    precondition ($end_ms != null && $end_ms > $now_ms) {
      error_type = "inputerror"
      error = "Invalid end time"
    }
  
    precondition ($end_ms != null && $end_ms <= $max_end_ms) {
      error_type = "inputerror"
      error = "End time cannot exceed 60 days from start time"
    }
  
    function.run "feud/clean_prize_includes" {
      input = {entries: $input.prize_includes}
    } as $prize_includes
  
    function.run "feud/clean_prize_includes_by_place" {
      input = {
        places       : $input.prize_includes_by_place
        winners_count: ($input.winners_count|first_notnull:1)|to_int
      }
    } as $prize_includes_by_place

    function.run "feud/clean_allowed_countries" {
      input = {countries: $input.allowed_countries}
    } as $allowed_countries

    function.run "feud/generate_slug" as $slug
    db.add feud {
      data = {
        user_id                : $user_id
        title                  : $input.title
        description            : $input.description
        item_specifics         : $input.item_specifics
        prize_includes         : $prize_includes
        prize_includes_by_place: $prize_includes_by_place
        allowed_countries: $allowed_countries
        item_media             : $input.item_media
        game_id                : $game_id
        start_time             : $now_ts
        end_time               : $input.end_time
        status                 : "active"
        is_free                : true
        is_private             : $input.is_private
        winners_count          : ($input.winners_count|first_notnull:1)|to_int
        slug                   : $slug
      }
    } as $feud
  }

  response = $feud
  guid = "OjZUug0o7u9meMP3Cn7SwVB3HdQ"
}