// Resolve feud winner after end time
query "feud/{feud_ref}/resolve_winner" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id to resolve
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    function.run "feud/resolve_winner" {
      input = {feud_id: $feud.id}
    } as $result
  }

  response = $result
}