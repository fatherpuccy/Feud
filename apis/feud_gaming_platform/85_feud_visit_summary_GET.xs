// Get visit counts per feud for a seller
query "feud/visit_summary" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int seller_user_id?
  }

  stack {
    function.run "feud/visit_summary" {
      input = {seller_user_id: $input.seller_user_id}
    } as $summary
  }

  response = $summary
}
