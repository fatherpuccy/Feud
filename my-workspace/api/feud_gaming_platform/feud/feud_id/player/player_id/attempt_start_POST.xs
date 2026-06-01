// Start a game attempt: issues a one-time, server-bound nonce used to validate
// the score submission. This is a core anti-bot control — it records a server
// timestamp so an impossibly-fast or replayed submission can be rejected.
query "feud/{feud_id}/player/{player_id}/attempt_start" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
  
    // Session token issued at login/registration — proves player identity.
    text player_token filters=trim|min:1
  }

  stack {
    // Validate player identity via session token before issuing a nonce.
    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player
  
    precondition ($player != null && $player.feud_id == $input.feud_id && ($player.session_token|first_notnull:"") != "" && $player.session_token == $input.player_token) {
      error_type = "unauthorized"
      error = "Invalid or missing player session token"
    }
  
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }
  
    precondition ($feud.status == "active") {
      error_type = "inputerror"
      error = "Feud is not active"
    }
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $end_ms {
      value = $feud.end_time|to_ms
    }
  
    precondition ($end_ms == null || $now_ms <= $end_ms) {
      error_type = "inputerror"
      error = "Feud has ended"
    }
  
    // Throttle how fast a single player can open game sessions.
    function.run "utils/rate_limit_check" {
      input = {
        key            : "attempt_start:" ~ ($input.player_id|to_text)
        max_requests   : 30
        window_seconds : 60
      }
    } as $_rl_start
  
    // Capture server-side anti-bot audit signals.
    var $client_ip {
      value = $env.remote_ip|first_notnull:""
    }
  
    var $user_agent {
      value = $env.http_user_agent|first_notnull:""
    }
  
    // Unguessable one-time nonce derived from the secret session token + high-res time.
    var $nonce {
      value = (($input.player_id|to_text) ~ "-" ~ ($now_ms|to_text) ~ "-" ~ $player.session_token ~ "-" ~ $client_ip)|sha256
    }
  
    db.add feud_attempt_session {
      data = {
        feud_id       : $input.feud_id
        feud_player_id: $input.player_id
        nonce         : $nonce
        started_at    : "now"
        used          : false
        client_ip     : $client_ip
        user_agent    : $user_agent
      }
    } as $session
  }

  response = {
    nonce: $nonce
  }

  guid = "feud-attempt-start-nonce-endpoint"
}
