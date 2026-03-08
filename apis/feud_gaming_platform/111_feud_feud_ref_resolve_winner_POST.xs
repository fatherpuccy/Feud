// Resolve feud winner after end time + send seller & winner emails
query "feud/{feud_ref}/resolve_winner" verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Feud slug or id to resolve
    text feud_ref filters=trim|min:1
  }

  stack {
    // 1) Resolve feud by ref
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud
  
    function.run require_seller_auth {
      input = {seller_user_id: $feud.user_id}
    } as $seller_auth
  
    // 2) Resolve winner (writes winner + updates feud)
    function.run "feud/resolve_winner" {
      input = {feud_id: $feud.id}
    } as $resolve_result
  
    // 3) Email seller: winner selected
    function.run "email/send_seller_winner_selected" {
      input = {feud_id: $feud.id}
    } as $seller_email
  
    // 4) Email winner(s): winner notification
    function.run "email/send_notify_winners" {
      input = {feud_id: $feud.id}
    } as $winner_emails
  
    // 5) Final response
    var $out {
      value = {
        ok            : true
        feud_id       : $feud.id
        resolve_result: $resolve_result
        seller_email  : $seller_email
        winner_emails : $winner_emails
      }
    }
  }

  response = $out
}