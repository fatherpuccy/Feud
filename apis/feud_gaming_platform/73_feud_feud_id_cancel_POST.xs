// Cancel a feud before it starts
query "feud/{feud_id}/cancel" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud id to cancel
    int feud_id? filters=min:1
  }

  stack {
    function.run "feud/cancel_feud" {
      input = {feud_id: $input.feud_id, seller_user_id: $auth.id}
    } as $feud
  }

  response = $feud
}