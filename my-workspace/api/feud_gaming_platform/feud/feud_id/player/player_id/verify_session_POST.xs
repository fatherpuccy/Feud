// Lightweight session token verification — called before consuming an attempt
query "feud/{feud_id}/player/{player_id}/verify_session" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
  
    // Session token to verify
    text player_token filters=trim|min:1
  }

  stack {
    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player
  
    precondition ($player != null && $player.feud_id == $input.feud_id) {
      error_type = "notfound"
      error = "Player not found"
    }
  
    var $stored_token {
      value = $player.session_token|first_notnull:""
    }
  
    var $valid {
      value = $stored_token != "" && $stored_token == $input.player_token
    }
  }

  response = {valid: $valid}
  guid = "9kChxMsWrqyvifObAD6fBX_-WGQ"
}