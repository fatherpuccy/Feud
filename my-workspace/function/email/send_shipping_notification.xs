// Sends a shipping notification email via ZeptoMail to the winner of a feud order.
function "email/send_shipping_notification" {
  input {
    int feud_order_id
  }

  stack {
    db.get feud_order {
      field_name = "id"
      field_value = $input.feud_order_id
    } as $feud_order
  
    // ✅ FIX: throw only when NOT found
    precondition ($feud_order != null) {
      error_type = "notfound"
      error = "Feud order not found."
    }
  
    // ✅ trim-safe required checks
    precondition (($feud_order.winner_email|trim|strlen) != 0) {
      error_type = "inputerror"
      error = "Winner email is required."
    }
  
    precondition (($feud_order.carrier|trim|strlen) != 0) {
      error_type = "inputerror"
      error = "Carrier information is required."
    }
  
    precondition (($feud_order.tracking_number|trim|strlen) != 0) {
      error_type = "inputerror"
      error = "Tracking number is required."
    }
  
    db.get feud {
      field_name = "id"
      field_value = $feud_order.feud_id
    } as $feud
  
    var $feud_title {
      value = $feud.title|first_notnull:"your FEUD prize"
    }
  
    var $to_email {
      value = $feud_order.winner_email|trim
    }
  
    var $recipient_name {
      value = ($feud_order.confirmed_full_name|trim)|first_notempty:$to_email
    }
  
    // ✅ Build bodies as vars (avoids the "~" parsing error)
    var $htmlbody {
      value = "<p>Hi " ~ $recipient_name ~ ",</p>" ~ "<p>Good news! Your prize for <strong>" ~ $feud_title ~ "</strong> has been shipped.</p>" ~ "<p><strong>Carrier:</strong> " ~ ($feud_order.carrier|trim) ~ "<br>" ~ "<strong>Tracking Number:</strong> " ~ ($feud_order.tracking_number|trim) ~ "</p>" ~ "<p>Please log in to FEUD to confirm receipt once it arrives.</p>" ~ "<p>Best,<br>The FEUD Team</p>"
    }
  
    var $textbody {
      value = "Hi " ~ $recipient_name ~ "\n\nGood news! Your prize for " ~ $feud_title ~ " has been shipped." ~ "\n\nCarrier: " ~ ($feud_order.carrier|trim) ~ "\nTracking Number: " ~ ($feud_order.tracking_number|trim) ~ "\n\nPlease log in to FEUD to confirm receipt once it arrives." ~ "\n\nBest,\nThe FEUD Team"
    }
  
    var $payload {
      value = {
        from    : {
          address: $env.ZEPTO_FROM_EMAIL
          name: $env.ZEPTO_FROM_NAME
        }
        to      : [
          {
            email_address: {
    var $from_address {
      value = $env.ZEPTO_FROM_NAME ~ " <" ~ $env.ZEPTO_FROM_EMAIL ~ ">"
    }

    var $payload {
      value = {
        from   : $from_address
        to     : [$to_email]
        subject: "📦 Your FEUD prize has been shipped!"
        html   : $htmlbody
        text   : $textbody
      }
    }
  
    try_catch {
      try {
        api.request {
          url = "https://api.resend.com/emails"
          method = "POST"
          params = $payload
          headers = []
            |push:"Authorization: Bearer " ~ $env.RESEND_API_KEY
            |push:"Content-Type: application/json"
            |push:"Accept: application/json"
        } as $api_response
      
        conditional {
          if ($api_response.response.status >= 200 && $api_response.response.status <= 299) {
            // success
          }
        
          else {
            throw {
              name = "ResendError"
              value = "Resend HTTP " ~ ($api_response.response.status|to_text) ~ ": " ~ ($api_response.response.result|json_encode)
            }
          }
        }
      }
    
      catch {
        throw {
          name = "ResendUnavailable"
          value = "Email service unavailable: " ~ ($error.message|first_notnull:"connection error")
        }
      }
    }
  
    var $response_object {
      value = {
        ok           : true
        feud_order_id: $feud_order.id
        feud_id      : $feud_order.feud_id
        to_email     : $to_email
        status       : $api_response.response.status
        result       : $api_response.response.result
      }
    }
  }

  response = $response_object
  guid = "pqmGzMMXZRjFTitsN60X9mE6lUs"
}