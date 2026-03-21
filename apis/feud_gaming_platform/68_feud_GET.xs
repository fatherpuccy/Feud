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
  
    // Base response holder
    var $rows {
      value = $feuds
    }
  
    // PAGED CASE: $rows is an object with .items (array)
    conditional {
      if ($rows.items != null) {
        var $items {
          value = []
        }
      
        foreach ($rows.items ?? []) {
          each as $f {
            db.query feud_order {
              where = $db.feud_order.feud_id == $f.id
              return = {type: "single"}
            } as $order
          
            // Use live registered-player count for analytics and list cards.
            db.query feud_player {
              where = $db.feud_player.feud_id == $f.id
              return = {type: "count"}
            } as $registered_player_count
          
            // Lookup seller for profile display
            db.get user {
              field_name = "id"
              field_value = $f.user_id
              output = ["id", "username", "profile_picture"]
            } as $seller_user
          
            // Start with null order fields
            var $f_with_order {
              value = $f
                |set:"order_id":null
                |set:"order_status":null
                |set:"tracking_number":null
                |set:"carrier":null
                |set:"players_count":$registered_player_count
                |set:"seller_name":$seller_user.username
                |set:"seller_profile_picture":$seller_user.profile_picture
            }
          
            // Overwrite if order exists
            conditional {
              if ($order != null) {
                var.update $f_with_order {
                  value = $f_with_order
                    |set:"order_id":$order.id
                    |set:"order_status":$order.status
                    |set:"tracking_number":$order.tracking_number
                    |set:"carrier":$order.carrier
                }
              }
            }
          
            array.push $items {
              value = $f_with_order
            }
          }
        }
      
        // Keep original paging object, only replace items
        var.update $rows {
          value = $rows|set:"items":$items
        }
      }
    }
  
    // NON-PAGED SAFETY CASE: if $feuds is already a list
    conditional {
      if ($rows.items == null && $feuds != null) {
        var $items_no_page {
          value = []
        }
      
        // $feuds may be a paged result object {items:[...]} or a raw array.
        // Use .items if present, otherwise fall back to $feuds itself (raw array), then [].
        var $feuds_items {
          value = $feuds.items ?? $feuds ?? []
        }
      
        foreach ($feuds_items) {
          each as $f {
            db.query feud_order {
              where = $db.feud_order.feud_id == $f.id
              return = {type: "single"}
            } as $order
          
            // Use live registered-player count for analytics and list cards.
            db.query feud_player {
              where = $db.feud_player.feud_id == $f.id
              return = {type: "count"}
            } as $registered_player_count
          
            // Lookup seller for profile display
            db.get user {
              field_name = "id"
              field_value = $f.user_id
              output = ["id", "username", "profile_picture"]
            } as $seller_user
          
            var $f_with_order {
              value = $f
                |set:"order_id":null
                |set:"order_status":null
                |set:"tracking_number":null
                |set:"carrier":null
                |set:"players_count":$registered_player_count
                |set:"seller_name":$seller_user.username
                |set:"seller_profile_picture":$seller_user.profile_picture
            }
          
            conditional {
              if ($order != null) {
                var.update $f_with_order {
                  value = $f_with_order
                    |set:"order_id":$order.id
                    |set:"order_status":$order.status
                    |set:"tracking_number":$order.tracking_number
                    |set:"carrier":$order.carrier
                }
              }
            }
          
            array.push $items_no_page {
              value = $f_with_order
            }
          }
        }
      
        var.update $rows {
          value = $items_no_page
        }
      }
    }
  }

  response = $rows
}