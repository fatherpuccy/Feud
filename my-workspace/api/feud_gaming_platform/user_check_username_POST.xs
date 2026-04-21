// Check username availability within a feud
query user_check_username verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    text username filters=trim
    int feud_id?
  }

  stack {
    // If no username provided, return available=false
    conditional {
      if ($input.username == null || $input.username == "") {
        var $resp {
          value = {available: false}
        }
      }
    
      else {
        // Check feud_player table when feud_id is provided (per-feud uniqueness)
        conditional {
          if ($input.feud_id != null) {
            db.query feud_player {
              where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.username == $input.username
              return = {type: "list"}
            } as $matches
          
            var $available {
              value = ($matches|count) == 0
            }
          
            var $resp {
              value = {available: $available}
            }
          }
        
          else {
            // Fallback: check global user table
            db.query user {
              where = $db.user.username == $input.username
              return = {type: "list"}
            } as $matches
          
            var $available {
              value = ($matches|count) == 0
            }
          
            var $resp {
              value = {available: $available}
            }
          }
        }
      }
    }
  }

  response = $resp
  guid = "IVL--MDGgmq8jOgc7_EZVcwM3bY"
}