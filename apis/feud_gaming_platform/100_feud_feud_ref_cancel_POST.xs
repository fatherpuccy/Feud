// Cancel an active feud
query "feud/{feud_ref}/cancel" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id to cancel
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "feud/cancel_feud" {
      input = {feud_ref: $input.feud_ref, seller_user_id: $auth.id}
    } as $result
  }

  response = $result
}