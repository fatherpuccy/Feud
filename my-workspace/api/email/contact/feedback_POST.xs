// Send authenticated contact/feedback submissions to FEUD support inbox
query "contact/feedback" verb=POST {
  api_group = "Email"
  auth = "user"

  input {
    text subject filters=trim
    text message filters=trim
  }

  stack {
    precondition (($input.subject|trim|strlen) != 0) {
      error_type = "inputerror"
      error = "Subject is required."
    }
  
    precondition (($input.message|trim|strlen) != 0) {
      error_type = "inputerror"
      error = "Message is required."
    }
  
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $user
  
    precondition ($user != null) {
      error_type = "notfound"
      error = "Authenticated user not found."
    }
  
    var $sender_email {
      value = ($user.email|trim)|first_notnull:""
    }
  
    var $sender_name {
      value = ($user.username|trim)|first_notempty:($user.first_name|trim)|first_notempty:($user.name|trim)|first_notempty:$sender_email|first_notempty:("User #" ~ ($user.id|to_text))
    }
  
    var $to_email {
      value = $env.SUPPORT_EMAIL_ADDRESS
    }
  
    var $subject_line {
      value = "[FEUD Contact] " ~ ($input.subject|trim)
    }
  
    var $htmlbody {
      value = "<p>A new contact submission was sent from FEUD.</p><p><strong>From:</strong> " ~ $sender_name ~ "</p><p><strong>User ID:</strong> " ~ ($user.id|to_text) ~ "</p><p><strong>Email:</strong> " ~ $sender_email ~ "</p><p><strong>Subject:</strong> " ~ ($input.subject|trim) ~ "</p><p><strong>Message:</strong></p><p>" ~ (($input.message|trim)|replace:"\n":"<br>") ~ "</p>"
    }
  
    var $textbody {
      value = "A new contact submission was sent from FEUD.\n\nFrom: " ~ $sender_name ~ "\nUser ID: " ~ ($user.id|to_text) ~ "\nEmail: " ~ $sender_email ~ "\nSubject: " ~ ($input.subject|trim) ~ "\n\nMessage:\n" ~ ($input.message|trim)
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
              name   : "FEUD Contact Inbox"
            }
          }
        ]
        subject : $subject_line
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
      value = {ok: true}
    }
  }

  response = $out
  tags = ["email", "contact", "feedback"]
  guid = "RWPChXNZpLWSneQRTo_uFwEsE8A"
}