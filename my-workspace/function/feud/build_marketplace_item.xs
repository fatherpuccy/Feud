// Build a normalized marketplace item payload from a feud row.
function "feud/build_marketplace_item" {
  input {
    json feud
  }

  stack {
    var $f {
      value = $input.feud
    }
  
    precondition ($f != null) {
      error_type = "inputerror"
      error = "feud is required"
    }
  
    var $seller {
      value = null
    }
  
    conditional {
      if ($f.user_id != null && $f.user_id != "" && $f.user_id != 0) {
        try_catch {
          try {
            db.get user {
              field_name = "id"
              field_value = $f.user_id
              output = [
                "id"
                "username"
                "profile_picture"
                "moderation_status"
                "country_of_residence"
              ]
            } as $seller
          }
        
          catch {
            // User may have been deleted
          }
        }
      }
    }
  
    var $game {
      value = null
    }
  
    conditional {
      if ($f.game_id != null && $f.game_id != "" && $f.game_id != 0) {
        try_catch {
          try {
            db.get game_library {
              field_name = "id"
              field_value = $f.game_id
            } as $game
          }
        
          catch {
            // Game may have been deleted
          }
        }
      }
    }
  
    // Use denormalized counters already stored on the feud row — avoids 2 per-feud queries
    var $players_count {
      value = $f.players_count|first_notnull:0
    }
  
    var $best_completion_time {
      value = $f.winner_time_ms
    }
  
    var $primary_image {
      value = null
    }
  
    foreach ($f.item_media|first_notnull:[]) {
      each as $media {
        conditional {
          if ($primary_image == null) {
            var.update $primary_image {
              value = $media
            }
          }
        }
      }
    }
  
    var $category {
      value = null
    }
  
    var $condition {
      value = null
    }
  
    var $ships_from_country {
      value = null
    }
  
    foreach ($f.item_specifics|first_notnull:[]) {
      each as $spec {
        // to_text, not `+ ""`: `+` is numeric addition here, and adding to a
        // text label throws "Not numeric", failing the whole marketplace.
        var $label {
          value = ($spec.label|first_notnull:"")|to_text
        }

        var $value_text {
          value = ($spec.value|first_notnull:"")|to_text
        }
      
        conditional {
          if ($category == null && (($label|contains:"category") || ($label|contains:"Category") || ($label|contains:"type") || ($label|contains:"Type"))) {
            var.update $category {
              value = $value_text
            }
          }
        }
      
        conditional {
          if ($condition == null && (($label|contains:"condition") || ($label|contains:"Condition"))) {
            var.update $condition {
              value = $value_text
            }
          }
        }
      
        conditional {
          if ($ships_from_country == null && (($label|contains:"ship") || ($label|contains:"Ship") || ($label|contains:"country") || ($label|contains:"Country"))) {
            var.update $ships_from_country {
              value = $value_text
            }
          }
        }
      }
    }
  
    conditional {
      if ($ships_from_country == null && $seller != null) {
        var.update $ships_from_country {
          value = $seller.country_of_residence
        }
      }
    }
  
    var $status {
      value = $f.status|first_notnull:"active"
    }
  
    var $now_ms {
      value = "now"|to_timestamp|to_ms
    }
  
    var $end_ms {
      value = null
    }
  
    try_catch {
      try {
        conditional {
          if ($f.end_time != null && $f.end_time != "") {
            var.update $end_ms {
              value = $f.end_time|to_ms
            }
          }
        }
      }
    
      catch {
        var.update $end_ms {
          value = null
        }
      }
    }
  
    conditional {
      if ($status == "completed") {
        var.update $status {
          value = "ended"
        }
      }
    }
  
    conditional {
      if ($status == "active" && $end_ms != null && $end_ms <= $now_ms) {
        var.update $status {
          value = "ended"
        }
      }
    }
  
    // Build safe seller fields
    var $s_name {
      value = ""
    }
  
    var $s_pic {
      value = null
    }
  
    var $s_verified {
      value = true
    }
  
    conditional {
      if ($seller != null) {
        var.update $s_name {
          value = $seller.username|first_notnull:""
        }
      
        var.update $s_pic {
          value = $seller.profile_picture
        }
      
        var.update $s_verified {
          value = ($seller.moderation_status == null || $seller.moderation_status == "active")
        }
      }
    }
  
    // Build safe game fields
    var $g_title {
      value = ""
    }
  
    conditional {
      if ($game != null) {
        var.update $g_title {
          value = $game.title|first_notnull:""
        }
      }
    }
  
    var $marketplace_item_response {
      value = {
        id                    : $f.id
        title                 : $f.title
        slug                  : $f.slug
        primary_image         : $primary_image
        game_type             : $g_title
        buy_attempt_price     : $f.entry_fee_amount
        buy_attempt_currency  : $f.entry_fee_currency
        end_time              : $f.end_time
        best_completion_time  : $best_completion_time
        players_count         : $players_count
        seller_name           : $s_name
        seller_profile_picture: $s_pic
        seller_verified       : $s_verified
        ships_from_country    : $ships_from_country
        status                : $status
        condition             : $condition
        category              : $category
        created_at            : $f.created_at
      }
    }
  }

  response = $marketplace_item_response
  guid = "WmvJE_bxpbuCW6dVH7iPwX9fuZk"
}