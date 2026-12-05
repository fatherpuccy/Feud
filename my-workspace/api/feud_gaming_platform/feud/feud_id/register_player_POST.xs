// Register a player for a feud
query "feud/{feud_id}/register_player" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    text full_name filters=min:1
    email email filters=trim|lower
    text phone filters=min:1
    text username filters=trim|min:1
    password password filters=min:8|minAlpha:1|minDigit:1
    text referrer_code_used?
  
    // From email/verify_code: proof this player owns the inbox. Required
    // since 2026-11-22: each email earns free Boost usage, so it must be real.
    text email_verification_token?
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
  
    // The inbox this address reaches, ignoring Gmail dots and +tags, so
    // aliases of one inbox can't register twice.
    function.run "email/canonicalize" {
      input = {email: $input.email}
    } as $canon
  
    function.run "email/is_disposable" {
      input = {domain: $canon.domain}
    } as $throwaway
  
    precondition ($throwaway.disposable == false) {
      error_type = "inputerror"
      error = "Please use a permanent email address, not a temporary inbox."
    }
  
    // Fast early exit — gives a clear error before hitting the unique constraint.
    // The raw comparison covers rows stored before email_canonical existed.
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && ($db.feud_player.email == $input.email || $db.feud_player.email_canonical == $canon.canonical)
      return = {type: "single"}
    } as $existing_player
  
    precondition ($existing_player == null) {
      error_type = "inputerror"
      error = "You are already registered for this feud."
    }
  
    // Fast early exit — username must also be unique within this feud.
    // Ignores case: usernames are also referral codes, matched without case.
    function.run "feud/username_taken" {
      input = {feud_id: $input.feud_id, username: $input.username}
    } as $username_taken
  
    precondition ($username_taken == false) {
      error_type = "inputerror"
      error = "That username is already taken in this feud."
    }
  
    // Digits-only form so spacing/dashes/parentheses cannot be used to slip the
    // same number past the duplicate check.
    var $phone_digits {
      value = "/[^0-9]/"|regex_replace:"":$input.phone
    }
  
    var $phone_normalized {
      value = "+" ~ $phone_digits
    }
  
    // The raw comparison covers legacy rows stored before normalization.
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && ($db.feud_player.phone == $phone_normalized || $db.feud_player.phone == $input.phone)
      return = {type: "single"}
    } as $existing_phone
  
    precondition ($existing_phone == null) {
      error_type = "inputerror"
      error = "This phone number is already registered for this feud."
    }
  
    // Email ownership: the token from email/verify_code must be for this feud
    // and this inbox, and confirmed within the last 2 hours. Checked before
    // the insert, so a bad token fails the registration with nothing created.
    var $verification_token {
      value = (($input.email_verification_token|first_notnull:"")|to_text)|trim
    }
  
    var $verification_id {
      value = 0
    }
  
    precondition ($verification_token != "") {
      error_type = "inputerror"
      error = "Please verify your email with the code we sent you."
    }
  
    conditional {
      if ($verification_token != "") {
        db.query email_verification {
          where = $db.email_verification.token == $verification_token && $db.email_verification.feud_id == $input.feud_id
          return = {type: "single"}
        } as $verification
      
        precondition ($verification != null) {
          error_type = "inputerror"
          error = "Please confirm your email again."
        }
      
        var $verified_ms {
          value = ($verification.verified_at|to_ms)|first_notnull:0
        }
      
        var $fresh_after_ms {
          value = ("now"|to_ms) - (2 * 3600 * 1000)
        }
      
        precondition ($verification.email_canonical == $canon.canonical && $verified_ms > $fresh_after_ms) {
          error_type = "inputerror"
          error = "Please confirm your email again."
        }
      
        var.update $verification_id {
          value = $verification.id
        }
      }
    }
  
    // A feud limited to certain countries can only be joined from them.
    function.run "geo/viewer_country" as $viewer
  
    function.run "geo/feud_visible" {
      input = {
        allowed_countries: $feud.allowed_countries
        country          : $viewer.country
      }
    } as $geo_check
  
    precondition ($geo_check.visible) {
      error_type = "accessdenied"
      error = "This Feud isn't available in your country."
    }
  
    // Referral code: another player's username in this feud. Resolved before the
    // insert, so a mistyped code fails the registration with nothing created.
    var $referral_code {
      value = (($input.referrer_code_used|first_notnull:"")|to_text)|trim
    }
  
    var $referrer {
      value = null
    }
  
    conditional {
      if ($referral_code != "") {
        function.run "referral/find_player_by_code" {
          input = {feud_id: $input.feud_id, code: $referral_code}
        } as $found_referrer
      
        precondition ($found_referrer != null) {
          error_type = "inputerror"
          error = "That referral code doesn't match any player in this feud."
        }
      
        var.update $referrer {
          value = $found_referrer
        }
      }
    }
  
    var $referrer_username {
      value = null
    }
  
    conditional {
      if ($referrer != null) {
        var.update $referrer_username {
          value = $referrer.username
        }
      }
    }
  
    // Wrap insert + count update in a transaction to prevent concurrent registrations
    // from producing a stale players_count on the feud.
    db.transaction {
      stack {
        db.add feud_player {
          data = {
            feud_id           : $input.feud_id
            full_name         : $input.full_name
            email             : $input.email
            email_canonical   : $canon.canonical
            phone             : $phone_normalized
            username          : $input.username
            password          : $input.password
            password_hash     : null
            referral_code     : $input.username
            referrer_code_used: $referrer_username
            status            : "registered"
            attempts_available: 0
          }
        } as $player
      
        // Count is done inside the transaction so it reflects exactly the committed state.
        db.query feud_player {
          where = $db.feud_player.feud_id == $input.feud_id
          return = {type: "count"}
        } as $registered_player_count
      
        db.edit feud {
          field_name = "id"
          field_value = $input.feud_id
          data = {players_count: $registered_player_count}
        } as $updated_feud
      }
    }
  
    // Remember who referred this player; their reward comes with this player's
    // first Boost purchase (referral/player_reward_on_purchase), and every
    // 10th player to join with their code earns them one too
    // (referral/player_reward_on_milestone).
    conditional {
      if ($referrer != null) {
        db.add player_referral {
          data = {
            feud_id           : $input.feud_id
            referrer_player_id: $referrer.id
            referred_player_id: $player.id
            status            : "pending"
          }
        } as $_player_referral
      
        // Wrapped so a reward failure can never cost the player a successful
        // registration; a missed milestone is picked up by the next one.
        try_catch {
          try {
            function.run "referral/player_reward_on_milestone" {
              input = {
                feud_id           : $input.feud_id
                referrer_player_id: $referrer.id
              }
            } as $_milestone_reward
          }
        
          catch {
            // Non-fatal — registration is already committed above.
          }
        }
      }
    }
  
    // The verification token works once: cleared now that it made a player.
    conditional {
      if ($verification_id > 0) {
        db.edit email_verification {
          field_name = "id"
          field_value = $verification_id
          data = {token: "", consumed_at: "now"|to_timestamp}
        } as $_consumed
      }
    }
  
    // Always create the feud_entry immediately (platform is 100% free; no payment step exists)
    function.run "feud/join_feud" {
      input = {feud_id: $input.feud_id, feud_player_id: $player.id}
    } as $_join_result
  
    // Generate a session token and persist it so the player can authenticate attempt submissions
    var $session_token {
      value = (($player.id|to_text) ~ "-" ~ ("now"|to_ms|to_text))|sha256
    }
  
    db.edit feud_player {
      field_name = "id"
      field_value = $player.id
      data = {session_token: $session_token}
    } as $__
  
    // Free Boost usage: $5 for a first-time email (balance/free_grant_due).
    // Wrapped so a Boost failure can never cost the player a successful
    // registration.
    try_catch {
      try {
        function.run "balance/free_grant_due" {
          input = {feud_player_id: $player.id}
        } as $_free_usage
      }
    
      catch {
        // Non-fatal — registration is already committed above.
      }
    }
  
    // Send registration confirmation email — wrapped so delivery failure
    // never prevents a successful registration response. Skipped for test
    // inboxes (4377742572.com, see email/send_code): that domain doesn't
    // exist, and bounces hurt the sender's reputation.
    conditional {
      if ($canon.domain != "4377742572.com") {
        try_catch {
          try {
            function.run "email/send_player_registration_confirm" {
              input = {
                player_name : $input.full_name
                player_email: $input.email
                feud_title  : $feud.title
              }
            } as $_email
          }

          catch {
            // Non-fatal — registration is already committed above.
          }
        }
      }
    }
  }

  response = {
    success      : true
    id           : $player.id
    session_token: $session_token
    player       : ```
      {
        id                : $player.id
        feud_id           : $player.feud_id
        full_name         : $player.full_name
        email             : $player.email
        phone             : $player.phone
        username          : $player.username
        referral_code     : $player.referral_code
        referrer_code_used: $player.referrer_code_used
        status            : $player.status
        attempts_available: $player.attempts_available|first_notnull:0
        created_at        : $player.created_at
        session_token     : $session_token
      }
      ```
    error        : null
  }

  guid = "e4LirkOKjpS1FKqBCpz8D04XyF4"
}