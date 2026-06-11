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
  
    // Guard: feud must be active or completed-but-no-winner (not cancelled/disputed/refunded/pending_confirmation)
    precondition ($feud.status == "active" || $feud.status == "completed") {
      error_type = "inputerror"
      error = "Feud is not in a resolvable state"
    }
  
    // 2) Resolve winner (writes winner + updates feud)
    function.run "feud/resolve_winner" {
      input = {feud_id: $feud.id}
    } as $resolve_result
  
    var $seller_email_job_id {
      value = null
    }
  
    var $winner_email_job_id {
      value = null
    }
  
    // 3+4) Queue seller + winner emails only when a winner was actually resolved
    conditional {
      if ($resolve_result.winner != null) {
        db.add email_job {
          data = {
            type   : "send_seller_winner_selected_free"
            payload: {feud_id: $feud.id}
            status : "pending"
          }
        } as $seller_email_job
      
        var.update $seller_email_job_id {
          value = $seller_email_job.id
        }
      
        db.add email_job {
          data = {
            type   : "send_notify_winners"
            payload: {feud_id: $feud.id}
            status : "pending"
          }
        } as $winner_email_job
      
        var.update $winner_email_job_id {
          value = $winner_email_job.id
        }
      }
    }
  
    // 5) Final response
    var $out {
      value = {
        ok                 : true
        feud_id            : $feud.id
        resolve_result     : $resolve_result
        seller_email_job_id: $seller_email_job_id
        winner_email_job_id: $winner_email_job_id
      }
    }
  }

  response = $out
  guid = "HXKFJjzqpkqMladMyzX9wPdW6NE"
}