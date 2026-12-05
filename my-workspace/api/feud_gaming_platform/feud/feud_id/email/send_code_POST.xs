//   Email a 6-digit code to someone signing up for a feud. The account is only
//   created once they confirm it (email/verify_code, then register_player).
// 
//   Refuses before sending anything if the address is a throwaway inbox, or if
//   the inbox it reaches (ignoring Gmail dots and +tags) is already registered
//   for this feud. Rate-limited per inbox and per caller, so the form can't be
//   used to flood someone's inbox.
query "feud/{feud_id}/email/send_code" verb=POST {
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
  
    function.run "email/canonicalize" {
      input = {email: $input.email}
    } as $canon
  
    precondition ($canon.domain != "") {
      error_type = "inputerror"
      error = "Please enter a valid email address."
    }
  
    function.run "email/is_disposable" {
      input = {domain: $canon.domain}
    } as $throwaway
  
    precondition ($throwaway.disposable == false) {
      error_type = "inputerror"
      error = "Please use a permanent email address, not a temporary inbox."
    }
  
    // Same check register_player makes, asked early so nobody waits for a
    // code they can't use. The raw comparison covers rows stored before
    // email_canonical existed.
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && ($db.feud_player.email == $input.email || $db.feud_player.email_canonical == $canon.canonical)
      return = {type: "single"}
    } as $existing_player
  
    precondition ($existing_player == null) {
      error_type = "inputerror"
      error = "You are already registered for this feud."
    }
  
    function.run "utils/rate_limit_check" {
      input = {
        key           : "email_code:" ~ $canon.canonical
        max_requests  : 5
        window_seconds: 900
      }
    } as $_rl_inbox
  
    var $caller_ip {
      value = ($env.$remote_ip|first_notnull:"")|to_text
    }
  
    function.run "utils/rate_limit_check" {
      input = {
        key           : "email_code_ip:" ~ $caller_ip
        max_requests  : 20
        window_seconds: 3600
      }
    } as $_rl_ip

    // Test inboxes (the user's rule, 2026-12-05): an address at
    // 4377742572.com is confirmed on the spot, no email sent, and the token
    // register_player needs comes straight back. The domain lives only here,
    // never in the page code.
    conditional {
      if ($canon.domain == "4377742572.com") {
        var $test_now_ms {
          value = "now"|to_ms
        }

        security.create_password {
          character_count = 32
          require_lowercase = true
          require_uppercase = true
          require_digit = true
          require_symbol = false
        } as $test_seed

        var $test_token {
          value = ($canon.canonical ~ "-" ~ $test_seed ~ "-" ~ $test_now_ms)|sha256
        }

        var $test_expires_at {
          value = "now"
            |to_timestamp
            |add_secs_to_timestamp:900
        }

        db.add email_verification {
          data = {
            feud_id        : $input.feud_id
            email          : $input.email
            email_canonical: $canon.canonical
            code_hash      : "test-inbox"
            expires_at     : $test_expires_at
            attempts       : 0
            verified_at    : "now"|to_timestamp
            token          : $test_token
          }
        } as $_test_verification

        return {
          value = {sent: false, verified: true, verification_token: $test_token}
        }
      }
    }

    // Random digits: a random string hashed, digits kept, first six taken. A
    // sha256 hex string holds about 40 digits, so six are always there.
    security.create_password {
      character_count = 32
      require_lowercase = true
      require_uppercase = true
      require_digit = true
      require_symbol = false
    } as $seed
  
    var $seed_hash {
      value = $seed|sha256
    }
  
    var $digits {
      value = "/[^0-9]/"|regex_replace:"":$seed_hash
    }
  
    var $code {
      value = $digits|substr:0:6
    }
  
    var $expires_at {
      value = "now"
        |to_timestamp
        |add_secs_to_timestamp:900
    }
  
    var $code_hash {
      value = ($canon.canonical ~ ":" ~ $code)|sha256
    }
  
    db.add email_verification {
      data = {
        feud_id        : $input.feud_id
        email          : $input.email
        email_canonical: $canon.canonical
        code_hash      : $code_hash
        expires_at     : $expires_at
        attempts       : 0
      }
    } as $verification
  
    var $html {
      value = "<!DOCTYPE html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1.0'><title>Your Feud code</title></head><body style='margin:0;padding:0;background-color:#F5F5F0;font-family:Helvetica Neue,Helvetica,Arial,sans-serif;'><table width='100%' cellpadding='0' cellspacing='0' style='background-color:#F5F5F0;padding:40px 20px;'><tr><td align='center'><table width='600' cellpadding='0' cellspacing='0' style='max-width:600px;width:100%;background-color:#ffffff;border-radius:8px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.06);'><tr><td style='background-color:#F97316;padding:32px 40px;text-align:center;'><h1 style='margin:0;color:#ffffff;font-size:30px;font-weight:800;letter-spacing:-0.5px;'>FEUD</h1></td></tr><tr><td style='padding:40px;text-align:center;'><p style='margin:0 0 20px;color:#374151;font-size:15px;line-height:1.6;'>Here is your code to confirm your email and join the <strong style='color:#1f2430;'>" ~ $feud.title ~ "</strong> Feud:</p><p style='margin:0 0 20px;color:#1f2430;font-size:36px;font-weight:800;letter-spacing:8px;font-family:Menlo,Consolas,monospace;'>" ~ $code ~ "</p><p style='margin:0;color:#6b7280;font-size:13px;line-height:1.6;'>It expires in 15 minutes. If you didn&#39;t ask for it, you can ignore this email.</p></td></tr><tr><td style='background-color:#F9FAFB;padding:24px 40px;border-top:1px solid #e5e7eb;text-align:center;'><a href='https://feuds.ca' style='color:#F97316;font-size:13px;font-weight:600;text-decoration:none;'>feuds.ca</a></td></tr></table></td></tr></table></body></html>"
    }
  
    var $text {
      value = "Your code to confirm your email and join the " ~ $feud.title ~ " Feud: " ~ $code ~ "\n\nIt expires in 15 minutes. If you didn't ask for it, you can ignore this email.\n\nThe Feud Team\nhttps://feuds.ca"
    }
  
    api.request {
      url = "https://api.resend.com/emails"
      method = "POST"
      params = {
        from   : "Feud <no-reply@feuds.ca>"
        to     : [$input.email]
        subject: "Your Feud code: " ~ $code
        html   : $html
        text   : $text
      }
    
      headers = []
        |push:"Authorization: Bearer " ~ $env.RESEND_API_KEY
        |push:"Content-Type: application/json"
        |push:"Accept: application/json"
    } as $resp
  
    var $sent {
      value = $resp.response.status >= 200 && $resp.response.status < 300
    }
  
    precondition ($sent) {
      error_type = "inputerror"
      error = "We couldn't send the code. Check the address and try again."
    }
  }

  response = {sent: true, expires_in_seconds: 900}
  guid = "rejwJZEahIBw3id4uY7uPbm750o"
}