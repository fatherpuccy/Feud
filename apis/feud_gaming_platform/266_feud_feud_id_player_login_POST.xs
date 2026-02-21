// Player login for a feud using email + password
query "feud/{feud_id}/player/login" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    email email filters=trim|lower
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
        var $input_password_hash {
          value = ($input.password|sha256)
        }

        var $stored_password_hash {
          value = ($player.password_hash|first_notnull:"")|trim
        }

        // Accept current SHA-256 hashes and temporarily allow legacy plaintext rows.
        var $valid {
          value = $stored_password_hash == $input_password_hash || $stored_password_hash == $input.password
        }
      
        conditional {
          if ($valid == false) {
            var $resp {
              value = {success: false, message: "Invalid credentials"}
            }
          }
        
          else {
            conditional {
              if ($stored_password_hash == $input.password) {
                db.edit feud_player {
                  field_name = "id"
                  field_value = $player.id
                  data = {password_hash: $input_password_hash}
                } as $player_upgraded
              
                var.update $player {
                  value = $player_upgraded
                }
              }
            }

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
                  score_time_ms     : $player.score_time_ms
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
