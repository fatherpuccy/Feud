// Submit a feud attempt time
query "feud/{feud_ref}/attempt" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id for the attempt
    text feud_ref filters=trim|min:1
  
    // Completion time in milliseconds
    int time_ms filters=min:1
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    function.run "feud/submit_attempt" {
      input = {
        feud_id: $feud.id
        user_id: $auth.id
        time_ms: $input.time_ms
      }
    } as $entry
  }

  response = $entry
  guid = "qGi8FaWXJ4sak8z0dLb1e9Gp9WY"
}