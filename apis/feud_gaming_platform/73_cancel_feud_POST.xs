// Cancel an active feud
query cancel_feud verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int feud_id
  }

  stack {
    function.run "feud/cancel_feud" {
      input = {feud_ref: $input.feud_id, user_id: $auth.id}
    } as $result
  }

  response = $result
}