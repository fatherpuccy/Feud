// Join a feud (creates pending entry)
query "feud/{feud_id}/join" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id to join
    int feud_id? filters=min:1
  }

  stack {
    function.run "feud/join_feud" {
      input = {feud_id: $input.feud_id, user_id: $auth.id}
    } as $entry
  }

  response = $entry
}