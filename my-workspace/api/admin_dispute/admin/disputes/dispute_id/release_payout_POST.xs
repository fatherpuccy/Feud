// Resolve dispute by releasing payout to seller (standard 90/10 split)
query "admin/disputes/{dispute_id}/release_payout" verb=POST {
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
  
    precondition ($dispute.status != "platform_takeover_pending" && $dispute.status != "resolved_refund" && $dispute.status != "resolved_release" && $dispute.status != "resolved_platform_takeover") {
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
  
    function.run "payment/release_feud_payout" {
      input = {feud_id: $feud.id}
    } as $payout_result
  
    db.transaction {
      stack {
        db.edit feud_dispute {
          field_name = "id"
          field_value = $dispute.id
          data = {
            status          : "resolved_release"
            resolution_notes: $input.resolution_notes
          }
        } as $updated
      
        db.add feud_dispute_admin_log {
          data = {
            dispute_id: $dispute.id
            admin_id  : $auth.id
            action    : "release_payout"
            note      : $input.resolution_notes
          }
        } as $log
      
        db.query feud_order {
          where = $db.feud_order.feud_id == $feud.id
          return = {type: "single"}
        } as $order
      
        conditional {
          if ($order != null) {
            db.edit feud_order {
              field_name = "id"
              field_value = $order.id
              data = {status: "released", payout_status: "released"}
            } as $order_updated
          }
        }
      }
    }
  
    var $out {
      value = {
        ok           : true
        dispute      : $updated
        payout_result: $payout_result
      }
    }
  
    function.run "utils/log_audit_event" {
      input = {
        user_id     : $auth.id
        endpoint    : "admin/disputes/{dispute_id}/release_payout"
        feud_id     : $feud.id
        dispute_id  : $dispute.id
        action      : "release_payout_to_seller"
        before_state: {status: $dispute.status}
        after_state : {status: "resolved_release"}
      }
    } as $__
  }

  response = $out
  tags = ["admin", "disputes"]
  guid = "onv9-O-iOoVWV_pePzevYWuxMBE"
}