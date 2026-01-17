// Submit a feud attempt time
query "feud/{feud_id}/attempt" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id for the attempt
    int feud_id? filters=min:1
  
    // Completion time in milliseconds
    int time_ms filters=min:1
  }

  stack {
    function.run "feud/submit_attempt" {
      input = {
        feud_id: $input.feud_id
        user_id: $auth.id
        time_ms: $input.time_ms
      }
    } as $entry
  }

  response = $entry
}