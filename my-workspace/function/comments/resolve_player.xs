// Validates a player's session for the comment section and returns the player.
// Same token rule as the boost endpoints: the player must belong to this feud and
// the token must match their current session.
function "comments/resolve_player" {
  input {
    int feud_id
    int player_id
    text player_token? filters=trim
  }

  stack {
    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player

    // A null column would otherwise poison the whole expression to null rather than false.
    var $authed {
      value = $player != null && $player.feud_id == $input.feud_id && ($player.session_token|first_notnull:"") != "" && $player.session_token == $input.player_token
    }

    precondition ($authed == true) {
      error_type = "accessdenied"
      error = "Your session has expired. Log in again to join the conversation."
    }

    precondition ($player.status != "disqualified") {
      error_type = "accessdenied"
      error = "Disqualified players can't take part in the comments."
    }
  }

  response = $player
  guid = "tuG2XlLXaalxRfuUPPmjtXRf90M"
}
