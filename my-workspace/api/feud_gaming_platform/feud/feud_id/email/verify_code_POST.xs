//  Check the 6-digit code from email/send_code. Right code: returns a one-time
//  verification_token that register_player requires. Only the newest code for
//  the inbox counts, it expires 15 minutes after sending, and 5 wrong guesses
//  use it up, so a 6-digit code can't be guessed by brute force.
query "feud/{feud_id}/email/verify_code" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    email email filters=trim|lower
    text code filters=trim
  }

  stack {
    function.run "email/canonicalize" {
      input = {email: $input.email}
    } as $canon

    function.run "utils/rate_limit_check" {
      input = {
        key           : "email_verify:" ~ $canon.canonical
        max_requests  : 15
        window_seconds: 900
      }
    } as $_rl

    db.query email_verification {
      where = $db.email_verification.feud_id == $input.feud_id && $db.email_verification.email_canonical == $canon.canonical
      sort = {email_verification.created_at: "desc"}
      return = {type: "single"}
    } as $row

    precondition ($row != null) {
      error_type = "inputerror"
      error = "Request a code first."
    }

    var $now_ms {
      value = "now"|to_ms
    }

    var $expires_ms {
      value = $row.expires_at|to_ms
    }

    precondition ($now_ms <= $expires_ms) {
      error_type = "inputerror"
      error = "That code has expired. Request a new one."
    }

    var $attempts {
      value = $row.attempts|first_notnull:0
    }

    precondition ($attempts < 5) {
      error_type = "inputerror"
      error = "Too many wrong codes. Request a new one."
    }

    // Typed with spaces or dashes ("123 456") still counts.
    var $typed {
      value = "/[^0-9]/"|regex_replace:"":$input.code
    }

    var $typed_hash {
      value = ($canon.canonical ~ ":" ~ $typed)|sha256
    }

    conditional {
      if ($typed_hash != $row.code_hash) {
        db.edit email_verification {
          field_name = "id"
          field_value = $row.id
          data = {attempts: $attempts + 1}
        } as $_wrong

        precondition (false) {
          error_type = "inputerror"
          error = "That code is wrong. Check the email and try again."
        }
      }
    }

    // Already confirmed: hand the same token back, so a double submit doesn't
    // strand the player. Once register_player uses it the inbox is
    // registered, and send_code refuses it from then on.
    var $token {
      value = ($row.token|first_notnull:"")|to_text
    }

    conditional {
      if ($token == "") {
        security.create_password {
          character_count = 32
          require_lowercase = true
          require_uppercase = true
          require_digit = true
          require_symbol = false
        } as $token_seed

        var.update $token {
          value = ($row.id ~ "-" ~ $token_seed ~ "-" ~ $now_ms)|sha256
        }

        db.edit email_verification {
          field_name = "id"
          field_value = $row.id
          data = {token: $token, verified_at: "now"|to_timestamp}
        } as $_verified
      }
    }
  }

  response = {verified: true, verification_token: $token}
  guid = "b3YZ0xXPbwPrpoGQP2bBRIp4KBU"
}
