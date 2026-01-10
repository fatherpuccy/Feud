// Record a visit to a feud
query "feud/{feud_id}/visit" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id? filters=min:1
  }

  stack {
    function.run "feud/track_visit" {
      input = {feud_id: $input.feud_id}
    } as $visit
  }

  response = $visit
}
