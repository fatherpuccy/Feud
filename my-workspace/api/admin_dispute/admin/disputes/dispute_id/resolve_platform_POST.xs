// Finalize platform-handled dispute after item is sent to winner
query "admin/disputes/{dispute_id}/resolve_platform" verb=POST {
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
  
    precondition ($dispute.status == "platform_takeover_pending") {
      error_type = "inputerror"
      error = "Dispute is not in platform fulfillment queue."
    }
  
    var $now_ts {
      value = "now"|to_timestamp
    }
  
    db.transaction {
      stack {
        db.edit feud_dispute {
          field_name = "id"
          field_value = $dispute.id
          data = {
            status          : "resolved_platform_takeover"
            resolution_notes: $input.resolution_notes|first_notnull:$dispute.resolution_notes
          }
        } as $updated
      
        db.add feud_dispute_admin_log {
          data = {
            dispute_id: $dispute.id
            admin_id  : $auth.id
            action    : "resolve_platform_fulfillment"
            note      : $input.resolution_notes
          }
        } as $log
      
        db.query feud_order {
          where = $db.feud_order.feud_id == $dispute.feud_id
          return = {type: "single"}
        } as $order
      
        conditional {
          if ($order != null) {
            db.edit feud_order {
              field_name = "id"
              field_value = $order.id
              data = {
                status       : "released"
                payout_status: "released"
                updated_at   : $now_ts
              }
            } as $order_updated
          }
        }
      }
    }
  
    var $out {
      value = {ok: true, dispute: $updated}
    }
  
    function.run "utils/log_audit_event" {
      input = {
        user_id     : $auth.id
        endpoint    : "admin/disputes/{dispute_id}/resolve_platform"
        feud_id     : $dispute.feud_id
        dispute_id  : $dispute.id
        action      : "resolve_platform_fulfillment"
        before_state: {status: $dispute.status}
        after_state : {status: "resolved_platform_takeover"}
      }
    } as $__
  }

  response = $out
  tags = ["admin", "disputes"]
  guid = "cmCO27ovM24666qfJsM-lgvB3Jg"
}