// Generate a unique, URL-safe password reset token for feud players
function "feud/generate_player_password_reset_token" {
  input {
    int feud_player_id
    int feud_id
    text email?
  }

  stack {
    var $email_safe {
      value = ($input.email|first_notnull:"")|trim
    }
  
    var $base {
      value = ("now"|to_ms|to_text) ~ "-player-" ~ ($input.feud_player_id|to_text) ~ "-feud-" ~ ($input.feud_id|to_text) ~ "-" ~ $email_safe ~ "-" ~ ($env.RESET_TOKEN_SALT|first_notnull:"feud") ~ "-"
    }
  
    var $candidate1 {
      value = ($base ~ "1")|sha256
    }
  
    var $candidate1_hash {
      value = $candidate1|sha256
    }
  
    db.query feud_player_password_reset_token {
      where = $db.feud_player_password_reset_token.token_hash == $candidate1_hash
      return = {type: "single"}
    } as $exists1
  
    conditional {
      if ($exists1 == null) {
        var $out {
          value = {token: $candidate1, token_hash: $candidate1_hash}
        }
      
        return {
          value = $out
        }
      }
    }
  
    var $candidate2 {
      value = ($base ~ "2")|sha256
    }
  
    var $candidate2_hash {
      value = $candidate2|sha256
    }
  
    db.query feud_player_password_reset_token {
      where = $db.feud_player_password_reset_token.token_hash == $candidate2_hash
      return = {type: "single"}
    } as $exists2
  
    conditional {
      if ($exists2 == null) {
        var $out {
          value = {token: $candidate2, token_hash: $candidate2_hash}
        }
      
        return {
          value = $out
        }
      }
    }
  
    var $candidate3 {
      value = ($base ~ "3")|sha256
    }
  
    var $candidate3_hash {
      value = $candidate3|sha256
    }
  
    db.query feud_player_password_reset_token {
      where = $db.feud_player_password_reset_token.token_hash == $candidate3_hash
      return = {type: "single"}
    } as $exists3
  
    conditional {
      if ($exists3 == null) {
        var $out {
          value = {token: $candidate3, token_hash: $candidate3_hash}
        }
      
        return {
          value = $out
        }
      }
    }
  
    // Fallback with random suffix
    var $candidate4 {
      value = ($base ~ ("now"|to_ms|to_text))|sha256
    }
  
    var $candidate4_hash {
      value = $candidate4|sha256
    }
  
    var $out {
      value = {token: $candidate4, token_hash: $candidate4_hash}
    }
  }

  response = $out
  guid = "jsrfqdYKKSHZJP5SJCWZhhMiceg"
}