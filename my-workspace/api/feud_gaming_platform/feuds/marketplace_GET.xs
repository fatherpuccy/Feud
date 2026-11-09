// Marketplace listing endpoint with search, filters, sorting, and pagination
query "feuds/marketplace" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    text q? filters=trim
    text category? filters=trim
    decimal min_price? filters=min:0
    decimal max_price? filters=min:0
    int min_players? filters=min:0
    int max_players? filters=min:0
    text country? filters=trim
    text condition? filters=trim
    enum sort?=ending_soon {
      values = [
        "ending_soon"
        "most_players"
        "highest_value"
        "lowest_price"
        "newest"
        "trending"
      ]
    }
  
    int page?=1 filters=min:1
    int page_size?=24 filters=min:1|max:100
  }

  stack {
    var $rows {
      value = null
    }
  
    conditional {
      if ($input.sort == "newest") {
        db.query feud {
          where = ($db.feud.status == "active" || $db.feud.status == "completed" || $db.feud.status == "cancelled" || $db.feud.status == "ended" || $db.feud.status == "disputed" || $db.feud.status == "refunded") && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed") && $db.feud.is_private != true
          sort = {feud.created_at: "desc"}
          return = {
            type  : "list"
            paging: {page: 1, per_page: 200, totals: true}
          }
        } as $rows
      }
    }
  
    conditional {
      if ($rows == null && $input.sort == "lowest_price") {
        db.query feud {
          where = ($db.feud.status == "active" || $db.feud.status == "completed" || $db.feud.status == "cancelled" || $db.feud.status == "ended" || $db.feud.status == "disputed" || $db.feud.status == "refunded") && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed") && $db.feud.is_private != true
          sort = {feud.entry_fee_amount: "asc"}
          return = {
            type  : "list"
            paging: {page: 1, per_page: 200, totals: true}
          }
        } as $rows
      }
    }
  
    conditional {
      if ($rows == null && $input.sort == "highest_value") {
        db.query feud {
          where = ($db.feud.status == "active" || $db.feud.status == "completed" || $db.feud.status == "cancelled" || $db.feud.status == "ended" || $db.feud.status == "disputed" || $db.feud.status == "refunded") && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed") && $db.feud.is_private != true
          sort = {feud.entry_fee_amount: "desc"}
          return = {
            type  : "list"
            paging: {page: 1, per_page: 200, totals: true}
          }
        } as $rows
      }
    }
  
    conditional {
      if ($rows == null && ($input.sort == "most_players" || $input.sort == "trending")) {
        db.query feud {
          where = ($db.feud.status == "active" || $db.feud.status == "completed" || $db.feud.status == "cancelled" || $db.feud.status == "ended" || $db.feud.status == "disputed" || $db.feud.status == "refunded") && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed") && $db.feud.is_private != true
          sort = {feud.players_count: "desc"}
          return = {
            type  : "list"
            paging: {page: 1, per_page: 200, totals: true}
          }
        } as $rows
      }
    }
  
    conditional {
      if ($rows == null) {
        db.query feud {
          where = ($db.feud.status == "active" || $db.feud.status == "completed" || $db.feud.status == "cancelled" || $db.feud.status == "ended" || $db.feud.status == "disputed" || $db.feud.status == "refunded") && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed") && $db.feud.end_time != null && $db.feud.is_private != true
          sort = {feud.end_time: "asc"}
          return = {
            type  : "list"
            paging: {page: 1, per_page: 200, totals: true}
          }
        } as $rows
      }
    }
  
    var $items {
      value = []
    }
  
    var $now_ms {
      value = "now"|to_timestamp|to_ms
    }

    // Feuds closed to the visitor's country are left out.
    function.run "geo/viewer_country" as $viewer
    var $rows_list {
      value = $rows.items ?? []
    }
    
    function.run "geo/filter_visible_feuds" {
      input = {feuds: $rows_list, country: $viewer.country}
    } as $visible_rows

    foreach ($visible_rows) {
      each as $f {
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
      
        // Use denormalized counters stored on the feud row — avoids 2 per-feud queries
        var $players_count {
          value = $f.players_count|first_notnull:0
        }
      
        // Best completion time: prefer winner_time_ms (set after resolve_winner),
        // otherwise query the fastest feud_entry for this feud (covers active feuds).
        var $best_completion_time {
          value = $f.winner_time_ms
        }
      
        conditional {
          if ($best_completion_time == null || $best_completion_time == 0) {
            try_catch {
              try {
                db.query feud_entry {
                  where = ($db.feud_entry.feud_id == $f.id) && ($db.feud_entry.best_time_ms != null) && ($db.feud_entry.best_time_ms > 0)
                  sort = {feud_entry.best_time_ms: "asc"}
                  return = {type: "list", paging: {page: 1, per_page: 1}}
                } as $best_entries
              
                var $best_list {
                  value = $best_entries.items
                    |first_notnull:$best_entries
                    |first_notnull:[]
                }
              
                var $best_count {
                  value = $best_list|count
                }
              
                conditional {
                  if ($best_count > 0) {
                    var $top_entry {
                      value = $best_list|first
                    }
                  
                    var.update $best_completion_time {
                      value = $top_entry.best_time_ms
                    }
                  }
                }
              }
            
              catch {
                // Entry lookup failed — leave best_completion_time as null
              }
            }
          }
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
      
        var $specs_text {
          value = ""
        }
      
        foreach ($f.item_specifics|first_notnull:[]) {
          each as $spec {
            var $label {
              value = ($spec.label|first_notnull:"")|to_text
            }
          
            var $value_text {
              value = ($spec.value|first_notnull:"")|to_text
            }
          
            text.append $specs_text {
              value = " " ~ $value_text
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
      
        var $include {
          value = true
        }
      
        conditional {
          if ($input.q != null && $input.q != "") {
            var $q_lower {
              value = $input.q|to_lower
            }
          
            var $seller_uname {
              value = ""
            }
          
            conditional {
              if ($seller != null) {
                var.update $seller_uname {
                  value = $seller.username|first_notnull:""
                }
              }
            }
          
            var $game_title {
              value = ""
            }
          
            conditional {
              if ($game != null) {
                var.update $game_title {
                  value = $game.title|first_notnull:""
                }
              }
            }
          
            var $matches {
              value = (($f.title|first_notnull:"")|to_lower|contains:$q_lower) || (($f.description|first_notnull:"")|to_lower|contains:$q_lower) || ($game_title|to_lower|contains:$q_lower) || (($category|first_notnull:"")|to_lower|contains:$q_lower) || (($specs_text|first_notnull:"")|to_lower|contains:$q_lower) || ($seller_uname|to_lower|contains:$q_lower)
            }
          
            conditional {
              if ($matches == false) {
                var.update $include {
                  value = false
                }
              }
            }
          }
        }
      
        conditional {
          if ($input.category != null && $input.category != "" && ($category == null || ($category|trim) != ($input.category|trim))) {
            var.update $include {
              value = false
            }
          }
        }
      
        conditional {
          if ($input.min_price != null && ($f.entry_fee_amount|first_notnull:0) < $input.min_price) {
            var.update $include {
              value = false
            }
          }
        }
      
        conditional {
          if ($input.max_price != null && ($f.entry_fee_amount|first_notnull:0) > $input.max_price) {
            var.update $include {
              value = false
            }
          }
        }
      
        conditional {
          if ($input.min_players != null && ($players_count|first_notnull:0) < $input.min_players) {
            var.update $include {
              value = false
            }
          }
        }
      
        conditional {
          if ($input.max_players != null && ($players_count|first_notnull:0) > $input.max_players) {
            var.update $include {
              value = false
            }
          }
        }
      
        conditional {
          if ($input.condition != null && $input.condition != "" && ($condition == null || ($condition|trim) != ($input.condition|trim))) {
            var.update $include {
              value = false
            }
          }
        }
      
        conditional {
          if ($input.country != null && $input.country != "" && $ships_from_country != null && (($ships_from_country|contains:$input.country) == false)) {
            var.update $include {
              value = false
            }
          }
        }
      
        conditional {
          if ($include) {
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
          
            array.push $items {
              value = {
                id                    : $f.id
                title                 : $f.title
                slug                  : $f.slug
                description           : $f.description
                item_specifics        : $f.item_specifics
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
        }
      }
    }
  
    var $total {
      value = $items|count
    }
  
    var $start {
      value = ($input.page - 1) * $input.page_size
    }
  
    var $end {
      value = $start + $input.page_size
    }
  
    var $paged {
      value = $items|slice:$start:$end
    }
  
    var $has_more {
      value = $end < $total
    }
  
    var $marketplace_response {
      value = {
        items     : $paged
        pagination: {
          page     : $input.page
          page_size: $input.page_size
          total    : $total
          has_more : $has_more
        }
      }
    }
  }

  response = $marketplace_response
  guid = "LvVsjbHOdm1f2pmoun7om2zntyw"
}