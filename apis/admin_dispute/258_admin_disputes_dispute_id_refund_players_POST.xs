// Resolve dispute by refunding players
query "admin/disputes/{dispute_id}/refund_players" verb=POST {
  api_group = "admin_dispute"
  auth = "feud_admin"

  input {
    int dispute_id filters=min:1
    text resolution_notes? filters=trim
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
  
    precondition ($dispute.status != "resolved_refund" && $dispute.status != "resolved_release") {
      error_type = "inputerror"
      error = "Dispute already resolved."
    }
  
    db.get feud {
      field_name = "id"
      field_value = $dispute.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found."
    }
  
    function.run "" {
      input = {feud_id: $feud.id}
    } as $refund_result
  
    db.edit feud_dispute {
      field_name = "id"
      field_value = $dispute.id
      data = {
        status          : "resolved_refund"
        resolution_notes: $input.resolution_notes
      }
    } as $updated
  
    db.add feud_dispute_admin_log {
      data = {
        dispute_id: $dispute.id
        admin_id  : $auth.id
        action    : "refund_players"
        note      : $input.resolution_notes
      }
    } as $log
  
    var $out {
      value = {
        ok           : true
        dispute      : $updated
        refund_result: $refund_result
      }
    }
  }

  response = $out
  tags = ["admin", "disputes"]
}