// Player login for a feud using email + password
query "feud/{feud_id}/player/login" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    text email filters=trim|lower|min:1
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
        var $stored_password {
          value = ($player.password|first_notnull:"")|trim
        }
      
        var $valid {
          value = false
        }
      
        conditional {
          if ($stored_password != "") {
            security.check_password {
              text_password = $input.password
              hash_password = $player.password
            } as $pass_ok
          
            conditional {
              if ($pass_ok) {
                var.update $valid {
                  value = true
                }
              }
            }
          }
        }
      
        conditional {
          if ($valid == false && (($player.password_hash|first_notnull:"")|trim) != "") {
            var $legacy_valid {
              value = $player.password_hash == ($input.password|sha256)
            }
          
            conditional {
              if ($legacy_valid) {
                var.update $valid {
                  value = true
                }
              
                db.edit feud_player {
                  field_name = "id"
                  field_value = $player.id
                  data = {password: $input.password, password_hash: null}
                } as $player
              }
            }
          }
        }
      
        conditional {
          if ($valid == false) {
            var $resp {
              value = {success: false, message: "Invalid credentials"}
            }
          }
        
          else {
            // Generate a fresh session token on every successful login
            var $session_token {
              value = (($player.id|to_text) ~ "-" ~ ("now"|to_ms|to_text))|sha256
            }
          
            db.edit feud_player {
              field_name = "id"
              field_value = $player.id
              data = {session_token: $session_token}
            } as $__
          
            var $resp {
              value = ```
                {
                  success: true
                  player : {
                    id                : $player.id
                    feud_id           : $player.feud_id
                    full_name         : $player.full_name
                    email             : $player.email
                    phone             : $player.phone
                    username          : $player.username
                    profile_picture   : $player.profile_picture
                    referral_code     : $player.referral_code
                    referrer_code_used: $player.referrer_code_used
                    attempts_available: $player.attempts_available|first_notnull:0
                    score_time_ms     : $player.score_time_ms
                    status            : $player.status
                    created_at        : $player.created_at
                    session_token     : $session_token
                  }
                }
                ```
            }
          }
        }
      }
    }
  }

  response = $resp
  guid = "0dgibVO1AyXXNs4UbG46NCF_kNs"
}