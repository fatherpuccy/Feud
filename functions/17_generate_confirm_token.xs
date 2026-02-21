// Generate a unique, high-entropy confirmation token for feud orders
function generate_confirm_token {
  input {
    int feud_id?
    int winner_feud_player_id?
  }

  stack {
    var $salt {
      value = $env.CONFIRM_TOKEN_SALT|first_notnull:($env.RESET_TOKEN_SALT|first_notnull:"confirm-default-salt")
    }

    security.create_password {
      character_count = 48
      require_lowercase = true
      require_uppercase = true
      require_digit = true
      require_symbol = false
      symbol_whitelist = ""
    } as $nonce1

    var $candidate1 {
      value = (($nonce1|trim) ~ "|" ~ ("now"|to_ms|to_text) ~ "|" ~ ($input.feud_id|first_notnull:"") ~ "|" ~ ($input.winner_feud_player_id|first_notnull:"") ~ "|" ~ $salt)|sha256
    }

    db.query feud_order {
      where = $db.feud_order.confirm_token == $candidate1
      return = {type: "single"}
    } as $exists1

    conditional {
      if ($exists1 == null) {
        return {
          value = $candidate1
        }
      }
    }

    security.create_password {
      character_count = 48
      require_lowercase = true
      require_uppercase = true
      require_digit = true
      require_symbol = false
      symbol_whitelist = ""
    } as $nonce2

    var $candidate2 {
      value = (($nonce2|trim) ~ "|" ~ ("now"|to_ms|to_text) ~ "|" ~ ($input.feud_id|first_notnull:"") ~ "|" ~ ($input.winner_feud_player_id|first_notnull:"") ~ "|" ~ $salt)|sha256
    }

    db.query feud_order {
      where = $db.feud_order.confirm_token == $candidate2
      return = {type: "single"}
    } as $exists2

    conditional {
      if ($exists2 == null) {
        return {
          value = $candidate2
        }
      }
    }

    security.create_password {
      character_count = 48
      require_lowercase = true
      require_uppercase = true
      require_digit = true
      require_symbol = false
      symbol_whitelist = ""
    } as $nonce3

    var $candidate3 {
      value = (($nonce3|trim) ~ "|" ~ ("now"|to_ms|to_text) ~ "|" ~ ($input.feud_id|first_notnull:"") ~ "|" ~ ($input.winner_feud_player_id|first_notnull:"") ~ "|" ~ $salt)|sha256
    }

    db.query feud_order {
      where = $db.feud_order.confirm_token == $candidate3
      return = {type: "single"}
    } as $exists3

    conditional {
      if ($exists3 == null) {
        return {
          value = $candidate3
        }
      }
    }

    security.create_password {
      character_count = 48
      require_lowercase = true
      require_uppercase = true
      require_digit = true
      require_symbol = false
      symbol_whitelist = ""
    } as $nonce4

    var $candidate4 {
      value = (($nonce4|trim) ~ "|" ~ ("now"|to_ms|to_text) ~ "|" ~ ($input.feud_id|first_notnull:"") ~ "|" ~ ($input.winner_feud_player_id|first_notnull:"") ~ "|" ~ $salt)|sha256
    }

    db.query feud_order {
      where = $db.feud_order.confirm_token == $candidate4
      return = {type: "single"}
    } as $exists4

    conditional {
      if ($exists4 == null) {
        return {
          value = $candidate4
        }
      }
    }

    security.create_password {
      character_count = 48
      require_lowercase = true
      require_uppercase = true
      require_digit = true
      require_symbol = false
      symbol_whitelist = ""
    } as $nonce5

    var $candidate5 {
      value = (($nonce5|trim) ~ "|" ~ ("now"|to_ms|to_text) ~ "|" ~ ($input.feud_id|first_notnull:"") ~ "|" ~ ($input.winner_feud_player_id|first_notnull:"") ~ "|" ~ $salt)|sha256
    }

    db.query feud_order {
      where = $db.feud_order.confirm_token == $candidate5
      return = {type: "single"}
    } as $exists5

    conditional {
      if ($exists5 == null) {
        return {
          value = $candidate5
        }
      }
    }

    precondition (false) {
      error = "Failed to generate unique confirmation token after 5 attempts."
    }
  }

  response = ""
}
