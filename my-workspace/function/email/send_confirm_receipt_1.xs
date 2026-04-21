function "email/send_confirm_receipt_1" {
  input {
    int feud_order_id
  }

  stack {
    db.get feud_order {
      field_name = "id"
      field_value = $input.feud_order_id
    } as $order
  
    precondition ($order != null) {
      error_type = "notfound"
      error = "Order not found."
    }
  
    precondition (($order.status|trim) == "awaiting_confirmation") {
      error_type = "inputerror"
      error = "Order is not awaiting confirmation."
    }
  
    precondition (($order.winner_email|trim|strlen) > 0) {
      error_type = "inputerror"
      error = "Winner email is required."
    }
  
    precondition (($order.confirm_token|trim|strlen) > 0) {
      error_type = "inputerror"
      error = "Missing confirm token."
    }
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $exp_ms {
      value = $order.confirm_token_expires_at|to_ms
    }
  
    precondition ($exp_ms == null || $now_ms <= $exp_ms) {
      error_type = "inputerror"
      error = "Confirmation link expired."
    }
  
    db.get feud {
      field_name = "id"
      field_value = $order.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found for this order."
    }
  
    var $feud_title {
      value = $feud.title|first_notnull:"your FEUD prize"
    }
  
    var $feud_slug {
      value = $feud.slug|first_notnull:""
    }
  
    precondition (($feud_slug|trim|strlen) > 0) {
      error_type = "inputerror"
      error = "Feud slug missing."
    }
  
    var $base_url {
      value = $env.FRONTEND_BASE_URL|first_notnull:"https://feuds.ca"
    }
  
    // UPDATED: use your real frontend route /feud/<slug>/confirm?token=...
    var $confirm_link {
      value = $base_url ~ "/feud/" ~ ($feud_slug|trim) ~ "/confirm?token=" ~ ($order.confirm_token|trim)
    }
  
    var $carrier {
      value = $order.carrier|trim|first_notnull:""
    }
  
    var $tracking {
      value = $order.tracking_number|trim|first_notnull:""
    }
  
    var $ship_html {
      value = ""
    }
  
    var $ship_text {
      value = ""
    }
  
    conditional {
      if (($carrier|strlen) > 0 && ($tracking|strlen) > 0) {
        var $ship_html {
          value = "<p><strong>Carrier:</strong> " ~ $carrier ~ "<br><strong>Tracking:</strong> " ~ $tracking ~ "</p>"
        }
      
        var $ship_text {
          value = "Carrier: " ~ $carrier ~ "\nTracking: " ~ $tracking ~ "\n\n"
        }
      }
    }
  
    var $btn_html {
      value = "<a href=\"" ~ $confirm_link ~ "\" style=\"display:inline-block;padding:12px 18px;background:#FF6A00;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;\">Confirm receipt</a>"
    }
  
    var $subject {
      value = "✅ Please confirm you received your FEUD prize"
    }
  
    var $htmlbody {
      value = "<p>Hi,</p><p>Your prize for <strong>" ~ $feud_title ~ "</strong> shows as delivered.</p>" ~ $ship_html ~ "<p>Please confirm receipt to finalize the order.</p>" ~ $btn_html ~ "<p>If the button doesn't work, use this link: " ~ $confirm_link ~ "</p><p>-- FEUD</p>"
    }
  
    var $textbody {
      value = "Your prize for " ~ $feud_title ~ " shows as delivered.\n\n" ~ $ship_text ~ "Confirm receipt here:\n" ~ $confirm_link ~ "\n\n-- FEUD"
    }
  
    var $payload {
      value = {
        from    : {
          address: $env.ZEPTO_FROM_EMAIL
          name   : $env.ZEPTO_FROM_NAME
        }
        to      : [
                {
                  email_address: {
                    address: ($order.winner_email|trim)
                    name   : ($order.confirmed_full_name|trim)|first_notempty:($order.winner_email|trim)
                  }
                }
              ]
        subject : $subject
        htmlbody: $htmlbody
        textbody: $textbody
      }
    }
  
    // Send via ZeptoMail — circuit-broken against service outages
    try_catch {
      try {
        api.request {
          url = "https://api.zeptomail.ca/v1.1/email"
          method = "POST"
          params = $payload
          headers = []
            |push:"Authorization: " ~ $env.ZEPTO_API_KEY
            |push:"Content-Type: application/json"
            |push:"Accept: application/json"
        } as $api_response
      
        // Success check
        conditional {
          if ($api_response.response.status >= 200 && $api_response.response.status <= 299) {
            // success
          }
        
          else {
            throw {
              name = "ZeptoMailError"
              value = "ZeptoMail HTTP " ~ ($api_response.response.status|to_text) ~ ": " ~ ($api_response.response.result|json_encode)
            }
          }
        }
      }
    
      catch {
        throw {
          name = "ZeptoMailUnavailable"
          value = "Email service unavailable: " ~ ($error.message|first_notnull:"connection error")
        }
      }
    }
  
    // Update counters on order
    var $now_ts {
      value = "now"|to_timestamp
    }
  
    var $new_count {
      value = ($order.emails_sent_count|first_notnull:0) + 1
    }
  
    db.edit feud_order {
      field_name = "id"
      field_value = $order.id
      data = {
        emails_sent_count : $new_count
        last_email_sent_at: $now_ts
        updated_at        : $now_ts
      }
    } as $order_updated
  
    var $response_object {
      value = {
        ok           : true
        feud_order_id: $order.id
        to_email     : $order.winner_email|trim
        confirm_link : $confirm_link
        payload      : $payload
        zepto_status : $api_response.response.status
        zepto_result : $api_response.response.result
        order_updated: $order_updated
      }
    }
  }

  response = $response_object
  guid = "Bw3tURnQeVpKQsQcxbwhxjE9eeQ"
}