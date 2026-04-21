// Second-admin confirmation step for seller account closure.
// Must be called by a different admin than the one who initiated pending_closure.
query "admin/seller/{user_id}/confirm_closure" verb=POST {
  api_group = "Admin Moderation"
  auth = "feud_admin"

  input {
    int user_id filters=min:1
    text decision filters=trim
  
    // decision must be "confirm" or "reject"
    text note? filters=trim
  }

  stack {
    precondition ($input.decision == "confirm" || $input.decision == "reject") {
      error_type = "inputerror"
      error = "decision must be 'confirm' or 'reject'."
    }
  
    db.get user {
      field_name = "id"
      field_value = $input.user_id
    } as $seller
  
    precondition ($seller != null) {
      error_type = "notfound"
      error = "Seller not found."
    }
  
    precondition ($seller.moderation_status == "pending_closure") {
      error_type = "inputerror"
      error = "Seller is not in pending_closure status."
    }
  
    // Prevent the same admin who initiated closure from also confirming it
    precondition ($auth.id != $seller.pending_closure_requested_by_admin_id) {
      error_type = "accessdenied"
      error = "The admin who initiated closure cannot also confirm it. A second admin must review."
    }
  
    var $now_ts {
      value = "now"|to_timestamp
    }
  
    var $outcome {
      value = ""
    }
  
    var $updated_seller {
      value = $seller
    }
  
    conditional {
      if ($input.decision == "confirm") {
        db.edit user {
          field_name = "id"
          field_value = $seller.id
          data = {
            moderation_status                    : "closed"
            closed_at                            : $now_ts
            pending_closure_requested_by_admin_id: null
            pending_closure_requested_at         : null
            pending_closure_reason               : null
          }
        } as $edited_seller
      
        var.update $updated_seller {
          value = $edited_seller
        }
      
        // Notify the seller their account has been permanently closed
        try_catch {
          try {
            function.run "email/send_seller_closed_second_strike" {
              input = {
                user_id: $seller.id
                feud_id: 0
                reason : $seller.pending_closure_reason|first_notnull:$input.note|first_notnull:"Policy violation."
              }
            } as $__
          }
        
          catch {
            // Non-fatal — closure proceeds even if notification email fails
          }
        }
      
        var.update $outcome {
          value = "closed"
        }
      }
    
      else {
        // Reject: return seller to "flagged" state
        db.edit user {
          field_name = "id"
          field_value = $seller.id
          data = {
            moderation_status                    : "flagged"
            pending_closure_requested_by_admin_id: null
            pending_closure_requested_at         : null
            pending_closure_reason               : null
          }
        } as $edited_seller
      
        var.update $updated_seller {
          value = $edited_seller
        }
      
        var.update $outcome {
          value = "closure_rejected"
        }
      }
    }
  
    // Log the decision in the moderation log
    db.add feud_moderation_log {
      data = {
        admin_id      : $auth.id
        seller_user_id: $seller.id
        action        : ($input.decision == "confirm" ? "confirm_closure" : "reject_closure")
        note          : $input.note
      }
    } as $log
  
    // Audit trail
    function.run "utils/log_audit_event" {
      input = {
        user_id    : $seller.id
        endpoint   : "admin/seller/{user_id}/confirm_closure"
        action     : "admin_seller_closure_" ~ $input.decision ~ "ed"
        after_state: {
        moderation_status: $updated_seller.moderation_status
        deciding_admin_id: $auth.id
        outcome          : $outcome
      }
      }
    } as $__
  
    var $out {
      value = {
        success: true
        data   : {
          seller : $updated_seller
          outcome: $outcome
        }
        error  : null
      }
    }
  }

  response = $out
  tags = ["admin", "moderation", "seller", "closure"]
  guid = "0QNiuCCKYmQmptehOC-pmjvzkrY"
}