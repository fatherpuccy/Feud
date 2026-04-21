// Seller submits tracking and moves order to awaiting_confirmation
query "orders/{order_id}/submit_tracking" verb=POST {
  api_group = "Orders"
  auth = "user"

  input {
    int order_id filters=min:1
    text tracking_number filters=trim|min:6|max:64
    text carrier? filters=trim
    text shipping_zone? filters=trim
    bool is_international?
  }

  stack {
    db.get feud_order {
      field_name = "id"
      field_value = $input.order_id
    } as $order
  
    precondition ($order != null) {
      error_type = "notfound"
      error = "Order not found."
    }
  
    precondition ($order.seller_user_id == $auth.id) {
      error_type = "accessdenied"
      error = "Only the seller can submit tracking for this order."
    }
  
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $seller
  
    precondition ($seller != null && ($seller.moderation_status == null || $seller.moderation_status != "closed")) {
      error_type = "accessdenied"
      error = "Seller account is closed."
    }
  
    precondition ($order.status == "awaiting_tracking") {
      error_type = "badrequest"
      error = "Tracking cannot be updated in the current status."
    }
  
    // Determine zone
    var $zone {
      value = $input.shipping_zone
    }
  
    conditional {
      if ($zone == "international" || $zone == "International" || $zone == "INTERNATIONAL") {
        var $zone {
          value = "international"
        }
      }
    
      elseif ($zone == "domestic" || $zone == "Domestic" || $zone == "DOMESTIC") {
        var $zone {
          value = "domestic"
        }
      }
    }
  
    conditional {
      if ($zone == null || $zone == "") {
        conditional {
          if ($input.is_international) {
            var $zone {
              value = "international"
            }
          }
        
          else {
            var $zone {
              value = "domestic"
            }
          }
        }
      }
    }
  
    conditional {
      if ($zone != "international" && $zone != "domestic") {
        var $zone {
          value = "domestic"
        }
      }
    }
  
    // Time math
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $expected_delivery_ms {
      value = $now_ms + 604800000
    }
  
    conditional {
      if ($zone == "international") {
        var $expected_delivery_ms {
          value = $now_ms + 1209600000
        }
      }
    }
  
    var $first_email_ms {
      value = $expected_delivery_ms + 86400000
    }
  
    var $now_ts {
      value = $now_ms|to_timestamp
    }
  
    var $expected_delivery_ts {
      value = $expected_delivery_ms|to_timestamp
    }
  
    var $first_email_ts {
      value = $first_email_ms|to_timestamp
    }
  
    db.edit feud_order {
      field_name = "id"
      field_value = $order.id
      data = {
        tracking_number      : $input.tracking_number
        carrier              : $input.carrier
        tracking_submitted_at: $now_ts
        expected_delivery_at : $expected_delivery_ts
        first_email_at       : $first_email_ts
        status               : "awaiting_confirmation"
        updated_at           : $now_ts
      }
    } as $updated
  
    // Queue shipping notification — async delivery, does not block this response
    db.add email_job {
      data = {
        type   : "send_shipping_notification"
        payload: {feud_order_id: $updated.id}
        status : "pending"
      }
    } as $ship_email_job
  
    // Set response object directly (no response_status here)
    var $out {
      value = {
        success          : true
        data             : $updated
        ship_email_job_id: $ship_email_job.id
        error            : null
      }
    }
  
    function.run "utils/log_audit_event" {
      input = {
        user_id     : $auth.id
        endpoint    : "orders/{order_id}/submit_tracking"
        feud_id     : $order.feud_id
        action      : "tracking_submitted"
        before_state: {order_status: $order.status}
        after_state : {
        order_status   : "awaiting_confirmation"
        tracking_number: $input.tracking_number
        carrier        : $input.carrier
      }
      }
    } as $__
  }

  response = $out
  tags = ["orders"]
  guid = "zKdOYsD3VZgVvRTIAxBSu7qUPko"
}