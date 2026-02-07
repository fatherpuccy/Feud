// Player login for a feud using email + password
query "feud/{feud_id}/player/login" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    text email filters=trim|min:1
    text password filters=min:1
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
  
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.email == $input.email
      return = {type: "list"}
    } as $players
  
    var $player {
      value = $players|first
    }
  
    conditional {
      if ($player == null) {
        var $resp {
          value = {success: false, message: "Player not found"}
        }
      }
    
      else {
        // Support both plain text and legacy SHA256-hashed passwords
        var $valid {
          value = $player.password_hash == $input.password || $player.password_hash == ($input.password|sha256)
        }
      
        conditional {
          if ($valid == false) {
            var $resp {
              value = {success: false, message: "Invalid credentials"}
            }
          }
        
          else {
            // Real score must come from a paid entry.
            db.query feud_entry {
              where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.feud_player_id == $player.id && $db.feud_entry.status == "paid" && $db.feud_entry.best_time_ms != null
              sort = {feud_entry.best_time_ms: "asc"}
              return = {type: "single"}
            } as $paid_best_entry
          
            var $resp {
              value = {
                success: true
                player : {
                  id                : $player.id
                  feud_id           : $player.feud_id
                  full_name         : $player.full_name
                  email             : $player.email
                  address           : $player.address
                  phone             : $player.phone
                  username          : $player.username
                  referral_code     : $player.referral_code
                  referrer_code_used: $player.referrer_code_used
                  attempts_available: $player.attempts_available|first_notnull:0
                  score_time_ms     : $paid_best_entry.best_time_ms
                  status            : $player.status
                  created_at        : $player.created_at
                }
              }
            }
          }
        }
      }
    }
  }

  response = $resp
}
