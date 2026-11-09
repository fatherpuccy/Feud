// List feuds with optional filters
query feud verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    enum status? {
      values = [
        "draft"
        "scheduled"
        "active"
        "ended"
        "pending_confirmation"
        "completed"
        "cancelled"
        "disputed"
        "refunded"
      ]
    }
  
    int user_id?
    int game_id?
    int page?=1 filters=min:1
    int per_page?=25 filters=min:1|max:100
  }

  stack {
    db.query feud {
      where = $db.feud.status ==? $input.status && $db.feud.user_id ==? $input.user_id && $db.feud.game_id ==? $input.game_id && ($db.feud.moderation_status == null || $db.feud.moderation_status != "removed")
      sort = {feud.start_time: "asc"}
      return = {
        type  : "list"
        paging: {
          page    : $input.page
          per_page: $input.per_page
          totals  : true
        }
      }
    } as $feuds
  
    var $source_items {
      value = $feuds.items ?? $feuds ?? []
    }

    // Public listings leave out feuds closed to the visitor's country. A
    // host's own list (user_id given) always shows every one of their feuds.
    // An unset int input can arrive as 0 rather than null.
    conditional {
      if ($input.user_id == null || $input.user_id == 0) {
        function.run "geo/viewer_country" as $viewer
        function.run "geo/filter_visible_feuds" {
          input = {feuds: $source_items, country: $viewer.country}
        } as $visible_items

        var.update $source_items {
          value = $visible_items
        }
      }
    }

    var $items {
      value = []
    }
  
    foreach ($source_items) {
      each as $f {
        // Look up the seller user for this feud
        var $seller_name {
          value = ""
        }
      
        var $seller_pic {
          value = null
        }
      
        var $seller_cover {
          value = null
        }
      
        try_catch {
          try {
            db.get user {
              field_name = "id"
              field_value = $f.user_id
              output = ["id", "username", "profile_picture", "cover_picture"]
            } as $seller_user
          
            conditional {
              if ($seller_user != null) {
                var.update $seller_name {
                  value = $seller_user.username|first_notnull:""
                }
              
                var.update $seller_pic {
                  value = $seller_user.profile_picture
                }
              
                var.update $seller_cover {
                  value = $seller_user.cover_picture
                }
              }
            }
          }
        
          catch {
            // Seller user may have been deleted — continue with defaults
          }
        }
      
        // Look up the order for this feud
        var $order_id {
          value = null
        }
      
        var $order_status {
          value = null
        }
      
        var $tracking_number {
          value = null
        }
      
        var $carrier {
          value = null
        }
      
        try_catch {
          try {
            db.query feud_order {
              where = $db.feud_order.feud_id == $f.id
              return = {type: "single"}
            } as $order
          
            conditional {
              if ($order != null) {
                var.update $order_id {
                  value = $order.id
                }
              
                var.update $order_status {
                  value = $order.status
                }
              
                var.update $tracking_number {
                  value = $order.tracking_number
                }
              
                var.update $carrier {
                  value = $order.carrier
                }
              }
            }
          }
        
          catch {
            // No order found — continue with null defaults
          }
        }
      
        // Look up best completion time from feud_entry when winner_time_ms is not set
        var $best_time {
          value = $f.winner_time_ms
        }
      
        conditional {
          if ($best_time == null || $best_time == 0) {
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
                  
                    var.update $best_time {
                      value = $top_entry.best_time_ms
                    }
                  }
                }
              }
            
              catch {
                // Entry lookup failed — continue with null
              }
            }
          }
        }
      
        // Total attempts recorded for this feud (across all players)
        var $attempts_count {
          value = 0
        }
      
        try_catch {
          try {
            db.query feud_attempt {
              where = $db.feud_attempt.feud_id == $f.id
              return = {type: "count"}
            } as $attempts_count_row
          
            var.update $attempts_count {
              value = $attempts_count_row|first_notnull:0
            }
          }
        
          catch {
            // Attempt count failed — keep 0
          }
        }
      
        var $f_with_order {
          value = $f
            |set:"order_id":$order_id
            |set:"order_status":$order_status
            |set:"tracking_number":$tracking_number
            |set:"carrier":$carrier
            |set:"players_count":$f.players_count ?? 0
            |set:"attempts_count":$attempts_count
            |set:"impressions_count":$f.impressions_count ?? 0
            |set:"seller_name":$seller_name
            |set:"seller_profile_picture":$seller_pic
            |set:"seller_cover_picture":$seller_cover
            |set:"best_completion_time":$best_time
        }
      
        array.push $items {
          value = $f_with_order
        }
      }
    }
  
    var $result {
      value = $items
    }
  
    conditional {
      if ($feuds.items != null) {
        var.update $result {
          value = $feuds|set:"items":$items
        }
      }
    }
  }

  response = $result
  guid = "O4nDY30PJ1kI27SRLC8m_gCCwts"
}