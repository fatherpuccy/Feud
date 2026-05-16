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
  
    // Idempotency guard: block duplicate resolution if winner already assigned
    precondition ($feud.winner_feud_player_id == null) {
      error_type = "inputerror"
      error = "Winner has already been resolved for this feud"
    }
  
    // Guard: feud must not already be in a post-resolution state
    precondition ($feud.status != "pending_confirmation" && $feud.status != "completed" && $feud.status != "disputed" && $feud.status != "refunded") {
      error_type = "inputerror"
      error = "Feud is not in a resolvable state"
    }
  
    // 2) Resolve winner (writes winner + updates feud)
    function.run "feud/resolve_winner" {
      input = {feud_id: $feud.id}
    } as $resolve_result
  
    // 3) Queue seller email — paid vs free feud get different templates
    // Paid: instructs seller to ship the item
    // Free: informs seller winner was selected, no shipping required
    conditional {
      if ($feud.is_free == true) {
        db.add email_job {
          data = {
            type   : "send_seller_winner_selected_free"
            payload: {feud_id: $feud.id}
            status : "pending"
          }
        } as $seller_email_job
      }

      else {
        db.add email_job {
          data = {
            type   : "send_seller_winner_selected"
            payload: {feud_id: $feud.id}
            status : "pending"
          }
        } as $seller_email_job
      }
    }
  
    // 4) Queue winner notification email
    db.add email_job {
      data = {
        type   : "send_notify_winners"
        payload: {feud_id: $feud.id}
        status : "pending"
      }
    } as $winner_email_job
  
    // 5) Final response
    var $out {
      value = {
        ok                 : true
        feud_id            : $feud.id
        resolve_result     : $resolve_result
        seller_email_job_id: $seller_email_job.id
        winner_email_job_id: $winner_email_job.id
      }
    }
  }

  response = $out
  guid = "HXKFJjzqpkqMladMyzX9wPdW6NE"
}