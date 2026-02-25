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
  
    db.get game_library {
      field_name = "id"
      field_value = $f.game_id
    } as $game
  
    db.query feud_player {
      where = $db.feud_player.feud_id == $f.id
      return = {type: "count"}
    } as $players_count
  
    db.query feud_player {
      where = $db.feud_player.feud_id == $f.id && $db.feud_player.score_time_ms != null
      sort = {feud_player.score_time_ms: "asc"}
      return = {type: "single"}
    } as $best_entry
  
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
        var $label {
          value = ($spec.label|first_notnull:"") + ""
        }
      
        var $value_text {
          value = ($spec.value|first_notnull:"") + ""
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
  
    var $marketplace_item_response {
      value = {
        id                    : $f.id
        title                 : $f.title
        slug                  : $f.slug
        primary_image         : $primary_image
        game_type             : $game.title
        buy_attempt_price     : $f.entry_fee_amount
        buy_attempt_currency  : $f.entry_fee_currency
        end_time              : $f.end_time
        best_completion_time  : $best_entry.score_time_ms
        players_count         : $players_count
        seller_name           : $seller.username
        seller_profile_picture: $seller.profile_picture
        seller_verified       : ($seller.moderation_status == null || $seller.moderation_status == "active")
        ships_from_country    : $ships_from_country
        status                : $status
        condition             : $condition
        category              : $category
        created_at            : $f.created_at
      }
    }
  }

  response = $marketplace_item_response
}