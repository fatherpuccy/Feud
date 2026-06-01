// Submit a feud attempt time for a specific player (no user auth required)
query "feud/{feud_id}/player/{player_id}/attempt" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
  
    // Completion time in milliseconds
    int time_ms filters=min:1
  
    // Session token issued at login/registration — required to prevent arbitrary score injection
    text player_token filters=trim|min:1
  
    // One-time game-start nonce issued by attempt_start — binds this score to a server-tracked session
    text attempt_nonce filters=trim|min:1
  }

  stack {
    // Validate player identity via session token before accepting any score
    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player
  
    precondition ($player != null && $player.feud_id == $input.feud_id && ($player.session_token|first_notnull:"") != "" && $player.session_token == $input.player_token) {
      error_type = "unauthorized"
      error = "Invalid or missing player session token"
    }
  
    // Throttle score submissions per player to block rapid-fire / scripted floods.
    function.run "utils/rate_limit_check" {
      input = {
        key            : "attempt_submit:" ~ ($input.player_id|to_text)
        max_requests   : 30
        window_seconds : 60
      }
    } as $_rl_submit
  
    // Validate the one-time game-start nonce. It must exist, belong to this
    // player+feud, and not have been consumed yet (prevents replay/scripting).
    db.query feud_attempt_session {
      where = $db.feud_attempt_session.nonce == $input.attempt_nonce && $db.feud_attempt_session.feud_player_id == $input.player_id && $db.feud_attempt_session.feud_id == $input.feud_id && $db.feud_attempt_session.used == false
      return = {type: "single"}
    } as $session
  
    precondition ($session != null) {
      error_type = "inputerror"
      error = "Invalid or expired game session. Please reload the page and play again."
    }
  
    // Consume the nonce immediately so it cannot be reused.
    db.edit feud_attempt_session {
      field_name = "id"
      field_value = $session.id
      data = {used: true}
    } as $__consumed
  
    // Server-measured wall-clock elapsed between game start and this submission.
    var $server_elapsed_ms {
      value = ("now"|to_ms) - ($session.started_at|to_ms)
    }
  
    var $client_ip {
      value = $env.remote_ip|first_notnull:""
    }
  
    var $user_agent {
      value = $env.http_user_agent|first_notnull:""
    }
  
    function.run "feud/submit_attempt" {
      input = {
        feud_id          : $input.feud_id
        feud_player_id   : $input.player_id
        time_ms          : $input.time_ms
        server_elapsed_ms: $server_elapsed_ms
        client_ip        : $client_ip
        user_agent       : $user_agent
      }
    } as $entry
  }

  response = $entry
  guid = "g-Zz7zTIsQ47jvrgY6q0i9dHatk"
}