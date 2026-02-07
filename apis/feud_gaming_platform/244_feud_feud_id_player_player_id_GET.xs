// Get a player's details by feud ID and player ID
query "feud/{feud_id}/player/{player_id}" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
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
  
    // Real score must come from a paid entry.
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.feud_player_id == $player.id && $db.feud_entry.status == "paid" && $db.feud_entry.best_time_ms != null
      sort = {feud_entry.best_time_ms: "asc"}
      return = {type: "single"}
    } as $paid_best_entry
  
    // Return player data without sensitive fields
    var $response {
      value = {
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

  response = $response[""]
}
