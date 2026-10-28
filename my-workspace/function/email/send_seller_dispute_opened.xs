// Seller notified that winner opened a dispute (include dispute details)
function "email/send_seller_dispute_opened" {
  input {
    int feud_dispute_id
  }

  stack {
    // 1) Load dispute
    db.get feud_dispute {
      field_name = "id"
      field_value = $input.feud_dispute_id
    } as $dispute
  
    precondition ($dispute != null) {
      error_type = "notfound"
      error = "Dispute not found."
    }
  
    // 2) Load feud + seller
    db.get feud {
      field_name = "id"
      field_value = $dispute.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found for this dispute."
    }
  
    db.get user {
      field_name = "id"
      field_value = $feud.user_id
    } as $seller
  
    precondition ($seller != null) {
      error_type = "notfound"
      error = "Seller not found."
    }
  
    precondition ((($seller.email|trim)|strlen) > 0) {
      error_type = "inputerror"
      error = "Seller email is missing."
    }
  
    // 3) Winner info (optional but helpful for seller)
    db.get feud_player {
      field_name = "id"
      field_value = $dispute.winner_feud_player_id
    } as $winner
  
    // 4) Vars
    var $feud_title {
      value = $feud.title|first_notnull:"your FEUD"
    }
  
    var $feud_slug {
      value = $feud.slug|first_notnull:""
    }
  
    var $to_email {
      value = $seller.email|trim
    }
  
    var $seller_name {
      value = ($seller.first_name|trim)|first_notempty:$to_email
    }
  
    var $winner_name {
      value = ($winner.full_name|trim)|first_notempty:($winner.username|trim)|first_notempty:"the winner"
    }
  
    var $winner_email {
      value = ($winner.email|trim)|first_notempty:""
    }
  
    var $nature {
      value = ($dispute.dispute_nature|trim)|first_notnull:"other"
    }
  
    // Human-friendly labels
    var $nature_label {
      value = "Other"
    }
  
    conditional {
      if ($nature == "not_arrived_after_eta") {
        var $nature_label {
          value = "Prize didn’t arrive after ETA"
        }
      }
    
      elseif ($nature == "arrived_damaged") {
        var $nature_label {
          value = "Prize arrived damaged"
        }
      }
    
      elseif ($nature == "arrived_different_from_pictures") {
        var $nature_label {
          value = "Prize different from pictures"
        }
      }
    
      elseif ($nature == "other") {
        var $nature_label {
          value = "Other"
        }
      }
    }
  
    var $desc {
      value = ($dispute.description|trim)|first_notempty:"(No description provided)"
    }
  
    var $has_picture {
      value = ($dispute.item_picture != null)
    }
  
    var $picture_line_html {
      value = ""
    }
  
    var $picture_line_text {
      value = ""
    }
  
    conditional {
      if ($has_picture) {
        var $picture_line_html {
          value = "<p><strong>Photo evidence:</strong> Provided (view in your dashboard for security).</p>"
        }
      
        var $picture_line_text {
          value = """
            
            Photo evidence: Provided (view in your dashboard for security).
            """
        }
      }
    }
  
    var $subject {
      value = " Dispute opened on your FEUD order"
    }
  
    // Same style you like: one-line expression
    var $htmlbody {
      value = "<p>Hi " ~ $seller_name ~ ",</p><p>A winner has opened a dispute for <strong>" ~ $feud_title ~ "</strong>.</p><p><strong>Status:</strong> Under review<br><strong>Dispute type:</strong> " ~ $nature_label ~ "</p><p><strong>Winner:</strong> " ~ $winner_name ~ ( (($winner_email|strlen) > 0) ? (" (" ~ $winner_email ~ ")") : "" ) ~ "</p><p><strong>Winner message:</strong><br>" ~ $desc ~ "</p>" ~ $picture_line_html ~ "<p>Our team is reviewing this dispute and will contact you as soon as possible to resolve it.</p><p>Thanks,<br>The FEUD Team</p>"
    }
  
    var $textbody {
      value = "Hi " ~ $seller_name ~ ",\n\nA winner has opened a dispute for " ~ $feud_title ~ ".\n\nStatus: Under review\nDispute type: " ~ $nature_label ~ "\nWinner: " ~ $winner_name ~ ( (($winner_email|strlen) > 0) ? (" (" ~ $winner_email ~ ")") : "" ) ~ "\n\nWinner message:\n" ~ $desc ~ $picture_line_text ~ "\nOur team is reviewing this dispute and will contact you as soon as possible to resolve it.\n\nThanks,\nThe FEUD Team"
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
  
    // 5) Send — circuit-broken against service outages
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
        ok             : true
        feud_dispute_id: $dispute.id
        feud_id        : $dispute.feud_id
        seller_user_id : $seller.id
        to_email       : $to_email
        zepto_status   : $api_response.response.status
        zepto_result   : $api_response.response.result
      }
    }
  }

  response = $response_object
  guid = "_NsffTsFeDoUzxhcvTKF08qVKvI"
}