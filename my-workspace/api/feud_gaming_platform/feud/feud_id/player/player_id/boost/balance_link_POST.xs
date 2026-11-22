//  Prove a Boost balance is yours, so this feud's player can use it
//  (docs/boost_balance_spec.md 3.6). The balance belongs to the player's
//  email; the proof is the password of a player in another feud that is
//  already linked to it (e.g. the feud where they topped up).
// 
//  Players who signed up with Google are linked automatically when their
//  Google account matches (balance/player_account), so they never need this.
// 
//  Tight rate limit: this checks passwords.
query "feud/{feud_id}/player/{player_id}/boost/balance_link" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token filters=trim|min:1
    text password filters=min:1
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "boost_balance_link:" ~ ($input.player_id|to_text)
        max_requests  : 5
        window_seconds: 900
      }
    } as $_rl
  
    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player
  
    precondition ($player != null && $player.feud_id == $input.feud_id && ($player.session_token|first_notnull:"") != "" && $player.session_token == $input.player_token) {
      error_type = "unauthorized"
      error = "Invalid or missing player session token"
    }
  
    function.run "balance/player_account" {
      input = {feud_player_id: $player.id}
    } as $before
  
    conditional {
      if ($before.status == "linked") {
        return {
          value = {linked: true, balance: $before}
        }
      }
    }
  
    precondition ($before.status == "needs_proof") {
      error_type = "inputerror"
      error = "There is no Boost usage to link"
    }
  
    db.query boost_balance_link {
      where = $db.boost_balance_link.account_id == $before.account_id
      return = {type: "list"}
    } as $links
  
    var $matched_player_id {
      value = 0
    }
  
    var $input_sha {
      value = $input.password|sha256
    }
  
    foreach ($links) {
      each as $l {
        conditional {
          if ($matched_player_id == 0) {
            db.get feud_player {
              field_name = "id"
              field_value = $l.feud_player_id
            } as $candidate
          
            conditional {
              if ($candidate != null) {
                var $stored {
                  value = ($candidate.password|first_notnull:"")|trim
                }
              
                conditional {
                  if ($stored != "") {
                    security.check_password {
                      text_password = $input.password
                      hash_password = $candidate.password
                    } as $pass_ok
                  
                    conditional {
                      if ($pass_ok) {
                        var.update $matched_player_id {
                          value = $candidate.id
                        }
                      }
                    }
                  }
                }
              
                // Older rows still on the legacy SHA-256 hash.
                var $legacy_hash {
                  value = ($candidate.password_hash|first_notnull:"")|trim
                }
              
                conditional {
                  if ($matched_player_id == 0 && $legacy_hash != "") {
                    conditional {
                      if ($legacy_hash == $input_sha) {
                        var.update $matched_player_id {
                          value = $candidate.id
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  
    precondition ($matched_player_id > 0) {
      error_type = "accessdenied"
      error = "That password doesn't match the player account that holds this Boost usage"
    }
  
    try_catch {
      try {
        db.add boost_balance_link {
          data = {
            feud_player_id       : $player.id
            account_id           : $before.account_id
            linked_via           : "password"
            proved_with_player_id: $matched_player_id
          }
        } as $_link
      }
    
      catch {
        var $_already {
          value = $error.message
        }
      }
    }
  
    function.run "balance/player_account" {
      input = {feud_player_id: $player.id}
    } as $after
  }

  response = {linked: true, balance: $after}
  guid = "er3OiaS5GmoqehJKxjbG1bMKSc8"
}