// Resolve dispute by retaining funds on platform and banning the seller
query "admin/disputes/{dispute_id}/release_to_platform" verb=POST {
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
  
    db.get user {
      field_name = "id"
      field_value = $feud.user_id
    } as $seller
  
    precondition ($seller != null) {
      error_type = "inputerror"
      error = "Seller not found."
    }
  
    var $now_ts {
      value = "now"|to_timestamp
    }
  
    function.run "payment/release_feud_payout_to_platform" {
      input = {feud_id: $feud.id}
    } as $payout_result
  
    db.transaction {
      stack {
        db.edit feud_dispute {
          field_name = "id"
          field_value = $dispute.id
          data = {
            status          : "platform_takeover_pending"
            resolution_notes: $input.resolution_notes
          }
        } as $updated
      
        db.add feud_dispute_admin_log {
          data = {
            dispute_id: $dispute.id
            admin_id  : $auth.id
            action    : "release_to_platform_and_ban_seller"
            note      : $input.resolution_notes
          }
        } as $log
      
        db.edit user {
          field_name = "id"
          field_value = $seller.id
          data = {
            flag_count       : ($seller.flag_count|first_notnull:0) + 1
            moderation_status: "closed"
            last_flagged_at  : $now_ts
            closed_at        : $now_ts
          }
        } as $seller_updated
      
        db.query feud_order {
          where = $db.feud_order.feud_id == $feud.id
          return = {type: "single"}
        } as $order
      
        conditional {
          if ($order != null) {
            db.edit feud_order {
              field_name = "id"
              field_value = $order.id
              data = {
                status       : "disputed"
                payout_status: "released"
                updated_at   : $now_ts
              }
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
        seller       : $seller_updated
      }
    }
  
    function.run "utils/log_audit_event" {
      input = {
        user_id     : $auth.id
        endpoint    : "admin/disputes/{dispute_id}/release_to_platform"
        feud_id     : $feud.id
        dispute_id  : $dispute.id
        action      : "release_to_platform"
        before_state: {status: $dispute.status}
        after_state : {
        status       : "platform_takeover_pending"
        seller_closed: true
      }
      }
    } as $__
  }

  response = $out
  tags = ["admin", "disputes"]
  guid = "IYkL7akDMxt5On0lRVQYewGGZV4"
}