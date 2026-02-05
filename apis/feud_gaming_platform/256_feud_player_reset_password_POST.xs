// Reset password for a feud player using emailed token (unauthenticated)
query "feud/player/reset_password" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    text token filters=trim|min:8
    text password filters=min:6
  }

  stack {
    var $token_hash {
      value = ($input.token|trim)|sha256
    }
  
    db.query feud_player_password_reset_token {
      where = $db.feud_player_password_reset_token.token_hash == $token_hash
      return = {type: "single"}
    } as $reset_token
  
    precondition ($reset_token != null) {
      error_type = "accessdenied"
      error = "Invalid or expired reset link."
    }
  
    precondition ($reset_token.used_at == null) {
      error_type = "accessdenied"
      error = "Reset link already used."
    }
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $exp_ms {
      value = $reset_token.expires_at|to_ms
    }
  
    precondition ($exp_ms != null && $now_ms <= $exp_ms) {
      error_type = "accessdenied"
      error = "Reset link expired."
    }
  
    db.get feud_player {
      field_name = "id"
      field_value = $reset_token.feud_player_id
    } as $player
  
    precondition ($player != null) {
      error_type = "notfound"
      error = "Player not found."
    }
  
    // Hash the new password
    var $new_password_hash {
      value = $input.password|sha256
    }
  
    db.edit feud_player {
      field_name = "id"
      field_value = $player.id
      data = {password_hash: $new_password_hash}
    } as $updated_player
  
    var $now_ts {
      value = "now"|to_timestamp
    }
  
    db.edit feud_player_password_reset_token {
      field_name = "id"
      field_value = $reset_token.id
      data = {used_at: $now_ts}
    } as $token_used
  
    var $out {
      value = {ok: true, feud_id: $reset_token.feud_id}
    }
  }

  response = $out
  tags = ["feud_player", "password_reset"]
}
