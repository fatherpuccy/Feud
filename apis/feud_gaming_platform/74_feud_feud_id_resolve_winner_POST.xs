// Resolve feud winner after end time
query "feud/{feud_id}/resolve_winner" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id to resolve
    int feud_id? filters=min:1
  }

  stack {
    function.run "feud/resolve_winner" {
      input = {feud_id: $input.feud_id}
    } as $feud
  }

  response = $feud
}