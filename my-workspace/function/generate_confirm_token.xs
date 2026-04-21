// Generate a unique, URL-safe confirmation token for feud orders
// fallback (never reached because we return above)
function generate_confirm_token {
  input {
    int feud_id?
    int winner_feud_player_id?
  }

  stack {
    var $base {
      value = ("now"|to_ms|to_text) ~ "-" ~ ($input.feud_id|first_notnull:"") ~ "-" ~ ($input.winner_feud_player_id|first_notnull:"") ~ "-"
    }
  
    var $candidate1 {
      value = ($base ~ "1")|sha256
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
  
    var $candidate2 {
      value = ($base ~ "2")|sha256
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
  
    var $candidate3 {
      value = ($base ~ "3")|sha256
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
  
    var $candidate4 {
      value = ($base ~ "4")|sha256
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
  
    var $candidate5 {
      value = ($base ~ "5")|sha256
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
  guid = "m21xKmuwsTvWlIjlG2idsIcBtR0"
}