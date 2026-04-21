// Generate a unique, URL-safe password reset token
function generate_password_reset_token {
  input {
    int user_id
    text email?
  }

  stack {
    var $email_safe {
      value = ($input.email|first_notnull:"")|trim
    }
  
    var $base {
      value = ("now"|to_ms|to_text) ~ "-" ~ ($input.user_id|to_text) ~ "-" ~ $email_safe ~ "-" ~ ($env.RESET_TOKEN_SALT|first_notnull:"") ~ "-"
    }
  
    var $candidate1 {
      value = ($base ~ "1")|sha256
    }
  
    var $candidate1_hash {
      value = $candidate1|sha256
    }
  
    db.query password_reset_token {
      where = $db.password_reset_token.token_hash == $candidate1_hash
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
  
    db.query password_reset_token {
      where = $db.password_reset_token.token_hash == $candidate2_hash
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
  
    db.query password_reset_token {
      where = $db.password_reset_token.token_hash == $candidate3_hash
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
  
    var $candidate4 {
      value = ($base ~ "4")|sha256
    }
  
    var $candidate4_hash {
      value = $candidate4|sha256
    }
  
    db.query password_reset_token {
      where = $db.password_reset_token.token_hash == $candidate4_hash
      return = {type: "single"}
    } as $exists4
  
    conditional {
      if ($exists4 == null) {
        var $out {
          value = {token: $candidate4, token_hash: $candidate4_hash}
        }
      
        return {
          value = $out
        }
      }
    }
  
    var $candidate5 {
      value = ($base ~ "5")|sha256
    }
  
    var $candidate5_hash {
      value = $candidate5|sha256
    }
  
    db.query password_reset_token {
      where = $db.password_reset_token.token_hash == $candidate5_hash
      return = {type: "single"}
    } as $exists5
  
    conditional {
      if ($exists5 == null) {
        var $out {
          value = {token: $candidate5, token_hash: $candidate5_hash}
        }
      
        return {
          value = $out
        }
      }
    }
  
    precondition (false) {
      error = "Failed to generate unique password reset token after 5 attempts."
    }
  }

  response = {}
  guid = "NDgTL0ADaSPeSBGQXmnliJ4efTM"
}