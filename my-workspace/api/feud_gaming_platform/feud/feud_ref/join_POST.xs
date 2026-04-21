// Join a feud (creates pending entry)
query "feud/{feud_ref}/join" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id to join
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    function.run "feud/join_feud" {
      input = {feud_id: $feud.id, user_id: $auth.id}
    } as $entry
  }

  response = $entry
  guid = "dGdRHbS6VnuOzdFLMb3874IbCh4"
}