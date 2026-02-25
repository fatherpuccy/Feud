// Register a player for a feud
query "feud/{feud_id}/register_player" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    text full_name filters=min:1
    email email filters=trim|lower
    text address filters=min:1
    text phone filters=min:1
    text username filters=trim|min:1
    password password filters=min:8|minAlpha:1|minDigit:1
    text referral_code?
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
  
    var $password_hash {
      value = $input.password|sha256
    }
  
    db.add feud_player {
      data = {
        feud_id           : $input.feud_id
        full_name         : $input.full_name
        email             : $input.email
        address           : $input.address
        phone             : $input.phone
        username          : $input.username
        password_hash     : $password_hash
        referral_code     : $input.username
        referrer_code_used: $input.referral_code
        status            : "registered"
        attempts_available: 0
      }
    } as $player
  
    // Keep feud.players_count in sync with total registered players.
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id
      return = {type: "count"}
    } as $registered_player_count
  
    db.edit feud {
      field_name = "id"
      field_value = $input.feud_id
      data = {players_count: $registered_player_count}
    } as $updated_feud
  
    // Find referrer if a referral code was provided
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.username == $input.referral_code && $db.feud_player.id != $player.id
      return = {type: "single"}
    } as $referrer
  
    // Create referral record if valid referrer found
    conditional {
      if ($referrer != null) {
        db.add referral {
          data = {
            feud_id           : $input.feud_id
            referrer_player_id: $referrer.id
            referred_player_id: $player.id
            approved          : false
            retry_granted     : false
            retry_used        : false
          }
        } as $referral_record
      }
    }
  }

  response = {
    success: true
    id     : $player.id
    player : ```
      {
        id                : $player.id
        feud_id           : $player.feud_id
        full_name         : $player.full_name
        email             : $player.email
        address           : $player.address
        phone             : $player.phone
        username          : $player.username
        referral_code     : $player.referral_code
        referrer_code_used: $player.referrer_code_used
        status            : $player.status
        attempts_available: $player.attempts_available|first_notnull:0
        created_at        : $player.created_at
      }
      ```
    error  : null
  }
}