// Sends "Seller: winner selected" email via ZeptoMail (no winner PII included)
function "email/send_seller_winner_selected" {
  input {
    int feud_id filters=min:1 {
      table = "feud"
    }
  }

  stack {
    // 1) Load feud
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found."
    }
  
    // 2) Resolve owner (seller) user id
    var $owner_user_id {
      value = $feud.user_id|first_notnull:$feud.user_id
    }
  
    precondition ($owner_user_id != null || $owner_user_id != 0) {
      error_type = "inputerror"
      error = "Feud has no owner user_id."
    }
  
    // 3) Load seller user
    db.get user {
      field_name = "id"
      field_value = $owner_user_id
    } as $seller
  
    precondition ($seller != null) {
      error_type = "notfound"
      error = "Seller user not found."
    }
  
    // 4) Require seller email
    precondition (($seller.email|trim|strlen) != 0) {
      error_type = "inputerror"
      error = "Seller email missing."
    }
  
    // 5) Build safe email content (no winner info)
    var $feud_title {
      value = $feud.title|first_notnull:"your FEUD"
    }
  
    var $to_email {
      value = $seller.email|trim
    }
  
    var $to_name {
      value = ($seller.first_name|trim)|first_notempty:$to_email
    }
  
    var $subject {
      value = "dY>' Winner selected for your FEUD"
    }
  
    // XS-safe: single-line string
    var $htmlbody {
      value = "<p>Your FEUD <strong>" ~ $feud_title ~ "</strong> has ended and a winner has been selected.</p><p>Please log in to FEUD to view the winner information and ship the item.</p><p><strong>For security</strong>, winner details are only visible inside your dashboard.</p><p>Thanks,<br>The FEUD Team</p>"
    }
  
    var $textbody {
      value = "Your FEUD " ~ $feud_title ~ " has ended and a winner has been selected.\n\nPlease log in to FEUD to view the winner information and ship the item.\nFor security, winner details are only visible inside your dashboard.\n\nThanks,\nThe FEUD Team"
    }
  
    // 6) ZeptoMail payload
    var $payload {
      value = {
        from    : {
          address: $env.ZEPTO_FROM_EMAIL
          name: $env.ZEPTO_FROM_NAME
        }
        to      : [
          {
            email_address: {
              address: $to_email
              name: $to_name
            }
          }
        ]
        subject : $subject
        htmlbody: $htmlbody
        textbody: $textbody
      }
    }
  
    // 7) Send email via ZeptoMail (CA) — circuit-broken against service outages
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
      
        // 8) Validate response using the known good shape
        conditional {
          if ($api_response.response.status >= 200 && $api_response.response.status < 300) {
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
  
    // 9) Response
    var $out {
      value = {
        ok            : true
        feud_id       : $feud.id
        seller_user_id: $seller.id
        to_email      : $to_email
        status        : $api_response.response.status
        result        : $api_response.response.result
      }
    }
  }

  response = $out
  guid = "-dD1LNA-b1fhEss6ruY7j01YrP0"
}