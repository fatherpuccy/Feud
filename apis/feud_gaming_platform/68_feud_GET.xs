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
      where = $db.feud.status ==? $input.status && $db.feud.user_id ==? $input.user_id && $db.feud.game_id ==? $input.game_id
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
  
    // If paging wrapper exists, enrich rows.items
    conditional {
      if ($rows.items != null) {
        var $items {
          value = []
        }
      
        foreach ($rows.items) {
          each as $f {
            db.query feud_order {
              where = $db.feud_order.feud_id == $f.id
              return = {type: "single"}
            } as $order
          
            // Start with null order fields
            var $f_with_order {
              value = $f
                |set:"order_id":null
                |set:"order_status":null
                |set:"tracking_number":null
                |set:"carrier":null
            }
          
            // Only access $order fields if order exists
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
      
        // Put enriched items back into paging object
        var.update $rows {
          value = $rows|set:"items":$items
        }
      }
    }
  
    // If no paging wrapper, enrich the list directly (safety)
    conditional {
      if ($rows.items == null && $feuds != null) {
        var $items_no_page {
          value = []
        }
      
        foreach ($feuds) {
          each as $f {
            db.query feud_order {
              where = $db.feud_order.feud_id == $f.id
              return = {type: "single"}
            } as $order
          
            var $f_with_order {
              value = $f
                |set:"order_id":null
                |set:"order_status":null
                |set:"tracking_number":null
                |set:"carrier":null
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
