// Cancel an active feud
query "feud/{feud_ref}/cancel" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "feud/cancel_feud" {
      input = {feud_ref: $input.feud_ref, user_id: $auth.id|to_text}
    } as $result
  }

  response = $result
  guid = "R5XqseEKNCgKL3ToE8aWbtrTBlU"
}