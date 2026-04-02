// Send a message from a player to a feud host via email
query "message/feud_host" verb=POST {
  api_group = "Email"

  input {
    int feud_id filters=min:1
    text message filters=trim
  
    // Honeypot: hidden field — must be empty. Bots that fill it are silently rejected.
    text website? filters=trim
  }

  stack {
    // Honeypot check — bots that fill this hidden field are rejected
    precondition (($input.website|first_notnull:""|strlen) == 0) {
      error_type = "inputerror"
      error = "Invalid submission."
    }
  
    function.run "utils/rate_limit_check" {
      input = {
        key           : "rl:msg:" + ($input.feud_id|to_text)
        max_requests  : 2
        window_seconds: 60
      }
    } as $rl
  
    // Validate inputs
    precondition (($input.message|trim|strlen) != 0) {
      error_type = "inputerror"
      error = "Message is required."
    }
  
    // Get the feud to retrieve title and host user_id
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found."
    }
  
    // Get the host/seller user details
    db.get user {
      field_name = "id"
      field_value = $feud.user_id
    } as $host_user
  
    precondition ($host_user != null) {
      error_type = "notfound"
      error = "Host user not found."
    }
  
    precondition (($host_user.email|trim|strlen) != 0) {
      error_type = "inputerror"
      error = "Host does not have a valid email address."
    }
  
    // Build the subject line
    var $subject_line {
      value = "Message about: " ~ ($feud.title|trim)
    }
  
    // Build HTML body
    var $htmlbody {
      value = "<p>Hi " ~ ($host_user.username|trim|first_notempty:($host_user.first_name|trim)|first_notempty:($host_user.name|trim)) ~ ",</p><p>You have received a message regarding your feud listing.</p><p><strong>Feud:</strong> " ~ ($feud.title|trim) ~ "</p><p><strong>Message:</strong></p><p>" ~ (($input.message|trim)|replace:"\n":"<br>") ~ "</p><p>---<br>This is an automated email from FEUD. Please do not reply to this email.</p>"
    }
  
    // Build text body
    var $textbody {
      value = "Hi " ~ ($host_user.username|trim|first_notempty:($host_user.first_name|trim)|first_notempty:($host_user.name|trim)) ~ ",\n\nYou have received a message regarding your feud listing.\n\nFeud: " ~ ($feud.title|trim) ~ "\n\nMessage:\n" ~ ($input.message|trim) ~ "\n\n---\nThis is an automated email from FEUD. Please do not reply to this email."
    }
  
    // Build ZeptoMail payload
    var $payload {
      value = {
        from    : {
          address: $env.ZEPTO_FROM_EMAIL
          name   : $env.ZEPTO_FROM_NAME
        }
        to      : [
                {
                  email_address: {
                    address: $host_user.email
                    name   : ($host_user.username|trim|first_notempty:($host_user.first_name|trim)|first_notempty:($host_user.name|trim))
                  }
                }
              ]
        subject : $subject_line
        htmlbody: $htmlbody
        textbody: $textbody
      }
    }
  
    // Send email via ZeptoMail API — circuit-broken against service outages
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
      
        // Check for success (2xx status code)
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
          value = "Email service temporarily unavailable. Please try again later."
        }
      }
    }
  
    var $out {
      value = {ok: true, message: "Email sent to host successfully."}
    }
  }

  response = $out
  tags = ["email", "message", "host", "zeptomail"]
}