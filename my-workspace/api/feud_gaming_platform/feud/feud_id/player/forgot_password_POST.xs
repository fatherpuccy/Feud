// Request a password reset email for a feud player (unauthenticated)
query "feud/{feud_id}/player/forgot_password" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    email email filters=trim|lower
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found"
    }
  
    // Find player by email in this feud
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.email == $input.email
      return = {type: "single"}
    } as $player
  
    // Always return ok even if player doesn't exist (security)
    conditional {
      if ($player == null) {
        var $out {
          value = {ok: true}
        }
      
        return {
          value = $out
        }
      }
    }
  
    function.run "feud/generate_player_password_reset_token" {
      input = {
        feud_player_id: $player.id
        feud_id       : $input.feud_id
        email         : $player.email
      }
    } as $token_data
  
    var $token_raw {
      value = $token_data.token
    }
  
    var $token_hash {
      value = $token_data.token_hash
    }
  
    // Expires in 1 hour
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $expires_ms {
      value = $now_ms + 3600000
    }
  
    var $expires_at {
      value = $expires_ms|to_timestamp
    }
  
    db.add feud_player_password_reset_token {
      data = {
        feud_player_id: $player.id
        feud_id       : $input.feud_id
        token_hash    : $token_hash
        expires_at    : $expires_at
        created_at    : "now"
      }
    } as $reset_record
  
    var $base_url {
      value = $env.FRONTEND_BASE_URL
        |first_notnull:"https://feudgames.com"
    }
  
    var $reset_link {
      value = $base_url ~ "/feud/" ~ $feud.slug ~ "/reset-password?token=" ~ ($token_raw|trim)
    }
  
    var $to_email {
      value = $player.email|trim
    }
  
    var $to_name {
      value = ($player.full_name|trim)|first_notempty:($player.username|trim)|first_notempty:$to_email
    }
  
    var $subject {
      value = "Reset your password for " ~ ($feud.title|first_notnull:"FEUD")
    }
  
    var $btn_html {
      value = "<a href=\"" ~ $reset_link ~ "\" style=\"display:inline-block;padding:12px 18px;background:#FF6A00;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:700;\">Reset Password</a>"
    }
  
    var $htmlbody {
      value = "<p>Hi " ~ $to_name ~ ",</p><p>We received a request to reset your password for the feud: <strong>" ~ ($feud.title|first_notnull:"FEUD") ~ "</strong>.</p><p>Click the button below to set a new password. This link expires in 1 hour.</p>" ~ $btn_html ~ "<p>If the button doesn't work, use this link: " ~ $reset_link ~ "</p><p>If you didn't request this, you can ignore this email.</p><p>-- FEUD</p>"
    }
  
    var $textbody {
      value = "Hi " ~ $to_name ~ ",\n\nWe received a request to reset your password for the feud: " ~ ($feud.title|first_notnull:"FEUD") ~ ".\n\nReset your password here (link expires in 1 hour):\n" ~ $reset_link ~ "\n\nIf you didn't request this, you can ignore this email.\n\n-- FEUD"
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
              name   : $to_name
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
          url = "https://api.zeptomail.com/v1.1/email"
          method = "POST"
          params = $payload
          headers = []
            |push:"Authorization: Zoho-enczapikey " ~ $env.ZEPTO_API_KEY
            |push:"Content-Type: application/json"
        } as $email_resp
      
        conditional {
          if ($email_resp.response.status >= 200 && $email_resp.response.status < 300) {
            // success
          }
        
          else {
            throw {
              name = "ZeptoMailError"
              value = "ZeptoMail HTTP " ~ ($email_resp.response.status|to_text) ~ ": " ~ ($email_resp.response.result|json_encode)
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
  tags = ["feud_player", "password_reset"]
  guid = "VRb2xS1v1BUXa80xQctj6XV9elA"
}