// Get visit counts per feud for a seller
query "feud/visit_summary" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int user_id?
  }

  stack {
    function.run "feud/visit_summary" {
      input = {user_id: $input.user_id}
    } as $summary
  }

  response = $summary
}
