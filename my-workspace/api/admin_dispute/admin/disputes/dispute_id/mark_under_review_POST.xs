// Mark dispute as under review
query "admin/disputes/{dispute_id}/mark_under_review" verb=POST {
  api_group = "admin_dispute"
  auth = "feud_admin"

  input {
    int dispute_id filters=min:1
    text admin_note? filters=trim
  }

  stack {
    db.get feud_dispute {
      field_name = "id"
      field_value = $input.dispute_id
    } as $dispute
  
    precondition ($dispute != null) {
      error_type = "notfound"
      error = "Dispute not found."
    }
  
    precondition ($dispute.status != "platform_takeover_pending" && $dispute.status != "resolved_refund" && $dispute.status != "resolved_release" && $dispute.status != "resolved_platform_takeover") {
      error_type = "inputerror"
      error = "Dispute already resolved."
    }
  
    db.edit feud_dispute {
      field_name = "id"
      field_value = $dispute.id
      data = {status: "under_review"}
    } as $updated
  
    db.add feud_dispute_admin_log {
      data = {
        dispute_id: $dispute.id
        admin_id  : $auth.id
        action    : "mark_under_review"
        note      : $input.admin_note
      }
    } as $log
  
    var $out {
      value = {ok: true, dispute: $updated}
    }
  
    function.run "utils/log_audit_event" {
      input = {
        user_id     : $auth.id
        endpoint    : "admin/disputes/{dispute_id}/mark_under_review"
        dispute_id  : $dispute.id
        action      : "mark_under_review"
        before_state: {status: $dispute.status}
        after_state : {status: "under_review"}
      }
    } as $__
  }

  response = $out
  tags = ["admin", "disputes"]
  guid = "yOf9iOlKV-hQdFkdW9jPXwlTdZs"
}