// Record a visit to a feud
query "feud/{feud_ref}/visit" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    text feud_ref filters=trim|min:1
    text session_id? filters=trim
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    function.run "feud/track_visit" {
      input = {feud_id: $feud.id, session_id: $input.session_id}
    } as $visit
  }

  response = $visit
}