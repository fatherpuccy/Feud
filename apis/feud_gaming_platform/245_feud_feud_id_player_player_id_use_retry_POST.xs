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
  
    // Ensure attempts are available
    precondition (($player.attempts_available|first_notnull:0) > 0) {
      error_type = "inputerror"
      error = "No attempts available"
    }
  
    // Decrement attempts
    db.edit feud_player {
      field_name = "id"
      field_value = $player.id
      data = {
        attempts_available: ($player.attempts_available|first_notnull:0) - 1
      }
    } as $updated_player
  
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
  
    var $resp {
      value = {
        success           : true
        attempts_remaining: $updated_player.attempts_available|first_notnull:0
      }
    }
  }

  response = $resp
}