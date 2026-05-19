// Consume one retry for a player (not requiring user authentication)
query "feud/{feud_id}/player/{player_id}/use_retry" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
  }

  stack {
    // Verify feud exists
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found"
    }
  
    // Load player record
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.id == $input.player_id
      return = {type: "list"}
    } as $players
  
    var $player {
      value = $players|first
    }
  
    precondition ($player != null) {
      error_type = "notfound"
      error = "Player not found"
    }

    // Derive is_free from entry_fee_amount (DB is_free column may be stale after column reset)
    var $is_free_effective {
      value = $feud.is_free == true || $feud.entry_fee_amount == null || $feud.entry_fee_amount == 0
    }

    // Pre-initialize $updated_player; only assigned for paid feuds
    var $updated_player {
      value = null
    }

    conditional {
      if ($is_free_effective != true) {
        // Ensure attempts are available (fast-fail on stale read)
        precondition (($player.attempts_available|first_notnull:0) > 0) {
          error_type = "inputerror"
          error = "No attempts available"
        }
      
        // Re-read and decrement inside a transaction to close the TOCTOU race window.
        // The fresh db.get sees the latest committed value; the db.edit row-lock
        // serialises concurrent decrements on the same player.
        db.transaction {
          stack {
            db.get feud_player {
              field_name = "id"
              field_value = $player.id
            } as $player_fresh
          
            precondition (($player_fresh.attempts_available|first_notnull:0) > 0) {
              error_type = "inputerror"
              error = "No attempts available"
            }
          
            db.edit feud_player {
              field_name = "id"
              field_value = $player_fresh.id
              data = {
                attempts_available: ($player_fresh.attempts_available|first_notnull:0) - 1
              }
            } as $edit_result

            var.update $updated_player {
              value = $edit_result
            }
          }
        }
      
        // Mark any pending referral as used (for auditing)
        db.query referral {
          where = $db.referral.referrer_player_id == $player.id && $db.referral.retry_granted == true && $db.referral.retry_used != true
          return = {type: "list"}
        } as $unused_referrals
      
        var $referral_to_mark {
          value = $unused_referrals|first
        }
      
        conditional {
          if ($referral_to_mark != null) {
            db.edit referral {
              field_name = "id"
              field_value = $referral_to_mark.id
              data = {retry_used: true}
            } as $referral_to_mark
          }
        }
      }
    }
  
    var $resp {
      value = {
        success           : true
        attempts_remaining: $updated_player.attempts_available|first_notnull:0
      }
    }
  }

  response = $resp
  guid = "pQQjzHt2jYKz-JPlNBJqdrVQ224"
}