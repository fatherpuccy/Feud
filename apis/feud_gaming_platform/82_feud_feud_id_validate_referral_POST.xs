// Validate a referral code for a specific feud against feud_player records
query "feud/{feud_id}/validate_referral" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id to validate against
    int feud_id filters=min:1
  
    // Referral code to check
    text referral_code filters=trim
  }

  stack {
    precondition ($input.referral_code != null && $input.referral_code != "") {
      error_type = "inputerror"
      error = "Referral code is required"
    }
  
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.referral_code == $input.referral_code
      return = {type: "list"}
    } as $players
  
    var $player {
      value = $players|first
    }
  
    precondition ($player != null) {
      error_type = "notfound"
      error = "Code not found"
    }
  }

  response = {
    feud_player_id: $player.id
    user_id       : $player.user_id
    full_name     : $player.full_name
    referral_code : $player.referral_code
  }
}
