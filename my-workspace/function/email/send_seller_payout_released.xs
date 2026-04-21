// Seller notified that winner confirmed receipt and payout is released
function "email/send_seller_payout_released" {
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
  
    // Only send when payout is released
    precondition (($order.status|trim) == "released") {
      error_type = "inputerror"
      error = "Order is not released yet."
    }
  
    precondition (($order.payout_status|trim) == "released") {
      error_type = "inputerror"
      error = "Payout is not marked as released."
    }
  
    db.get user {
      field_name = "id"
      field_value = $order.seller_user_id
    } as $seller
  
    precondition ($seller != null) {
      error_type = "notfound"
      error = "Seller not found."
    }
  
    precondition ((($seller.email|trim)|strlen) > 0) {
      error_type = "inputerror"
      error = "Seller email is missing."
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
      value = $feud.title|first_notnull:"your FEUD"
    }
  
    var $to_email {
      value = $seller.email|trim
    }
  
    var $seller_name {
      value = ($seller.first_name|trim)|first_notempty:$to_email
    }
  
    var $subject {
      value = "✅ Winner confirmed receipt - payout released"
    }
  
    // Same style as your confirm_receipt_2: one expression on one line
    var $htmlbody {
      value = "<p>Hi " ~ $seller_name ~ ",</p><p>Good news — the winner confirmed receipt for <strong>" ~ $feud_title ~ "</strong>.</p><p>Your payout has been <strong>released</strong>. It usually arrives in <strong>1–2 business days</strong> depending on your bank and payout method.</p><p>If you have any issues, reply to this email and our team will help.</p><p>Thanks,<br>The FEUD Team</p>"
    }
  
    var $textbody {
      value = "Hi " ~ $seller_name ~ ",\n\nGood news — the winner confirmed receipt for " ~ $feud_title ~ ".\n\nYour payout has been released. It usually arrives in 1–2 business days depending on your bank and payout method.\n\nIf you have any issues, reply to this email and our team will help.\n\nThanks,\nThe FEUD Team"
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
              address: $to_email
              name   : $seller_name
            }
          }
        ]
        subject : $subject
        htmlbody: $htmlbody
        textbody: $textbody
      }
    }
  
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
  
    var $response_object {
      value = {
        ok           : true
        feud_order_id: $order.id
        feud_id      : $order.feud_id
        to_email     : $to_email
        zepto_status : $api_response.response.status
        zepto_result : $api_response.response.result
      }
    }
  }

  response = $response_object
  guid = "zgQ03xub-TUJVbqtxXoaqsU8Nfw"
}