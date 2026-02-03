// Get visit counts per feud for a seller
query "feud/visit_summary" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    int user_id?
  }

  stack {
    // Use provided user_id or fall back to authenticated user
    var $effective_user_id {
      value = $input.user_id
    }
  
    conditional {
      if ($effective_user_id == null || $effective_user_id <= 0) {
        var.update $effective_user_id {
          value = $auth.id
        }
      }
    }
  
    function.run "feud/visit_summary" {
      input = {user_id: $effective_user_id}
    } as $summary
  }

  response = $summary
}