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
    // Single query: joins seller user (inner) and feud_order (left).
    // players_count is already denormalized on the feud row — no per-row queries needed.
    db.query feud {
      join = {
        user      : {table: "user", where: $db.feud.user_id == $db.user.id}
        feud_order: {
          table: "feud_order"
          type : "left"
          where: $db.feud.id == $db.feud_order.feud_id
        }
      }
    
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
  
    // Map joined fields to flat response shape — zero per-row DB queries
    var $source_items {
      value = $feuds.items ?? $feuds ?? []
    }
  
    var $items {
      value = []
    }
  
    foreach ($source_items) {
      each as $f {
        // Start with null order fields; use denormalized players_count from feud row
        var $f_with_order {
          value = $f
            |set:"order_id":null
            |set:"order_status":null
            |set:"tracking_number":null
            |set:"carrier":null
            |set:"players_count":$f.players_count ?? 0
            |set:"seller_name":$f.user.username
            |set:"seller_profile_picture":$f.user.profile_picture
        }
      
        // Merge order fields when an order exists
        conditional {
          if ($f.feud_order != null) {
            var.update $f_with_order {
              value = $f_with_order
                |set:"order_id":$f.feud_order.id
                |set:"order_status":$f.feud_order.status
                |set:"tracking_number":$f.feud_order.tracking_number
                |set:"carrier":$f.feud_order.carrier
            }
          }
        }
      
        array.push $items {
          value = $f_with_order
        }
      }
    }
  
    // Restore paging envelope when present; return flat array otherwise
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
}