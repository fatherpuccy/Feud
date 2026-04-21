// Remove a feud and apply seller strike logic
query "admin/feuds/{feud_id}/remove_and_flag" verb=POST {
  api_group = "Admin Moderation"
  auth = "feud_admin"

  input {
    int feud_id filters=min:1
    text reason? filters=trim
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found."
    }
  
    db.get user {
      field_name = "id"
      field_value = $feud.user_id
    } as $seller
  
    precondition ($seller != null) {
      error_type = "notfound"
      error = "Seller not found."
    }
  
    var $now_ts {
      value = "now"|to_timestamp
    }
  
    var $reason {
      value = $input.reason
    }
  
    db.edit feud {
      field_name = "id"
      field_value = $feud.id
      data = {
        moderation_status   : "removed"
        removed_at          : $now_ts
        reviewed_at         : $now_ts
        reviewed_by_admin_id: $auth.id
        removal_reason      : $reason
      }
    } as $updated_feud
  
    var $strike_outcome {
      value = "none"
    }
  
    var $email_result {
      value = null
    }
  
    var $updated_user {
      value = $seller
    }
  
    // Re-read seller inside a transaction to serialize concurrent admin actions
    // and prevent the flag_count race condition (both reads seeing the same stale count).
    db.transaction {
      stack {
        db.get user {
          field_name = "id"
          field_value = $seller.id
        } as $seller_fresh
      
        var $current_status {
          value = $seller_fresh.moderation_status|first_notnull:"active"
        }
      
        var $flag_count {
          value = $seller_fresh.flag_count|first_notnull:0
        }
      
        conditional {
          if ($current_status == "active") {
            var $next_flag_count {
              value = $flag_count + 1
            }
          
            db.edit user {
              field_name = "id"
              field_value = $seller.id
              data = {
                flag_count       : $next_flag_count
                moderation_status: "flagged"
                last_flagged_at  : $now_ts
              }
            } as $edited_user
          
            var.update $updated_user {
              value = $edited_user
            }
          
            function.run "email/send_seller_flagged_first_strike" {
              input = {
                user_id: $seller.id
                feud_id: $feud.id
                reason : $reason
              }
            } as $email_first
          
            var.update $email_result {
              value = $email_first
            }
          
            var.update $strike_outcome {
              value = "flagged_first_strike"
            }
          }
        
          elseif ($current_status == "flagged") {
            var $next_flag_count {
              value = $flag_count + 1
            }
          
            // Second strike: enter pending_closure — requires a second admin to confirm
            db.edit user {
              field_name = "id"
              field_value = $seller.id
              data = {
                flag_count                           : $next_flag_count
                moderation_status                    : "pending_closure"
                pending_closure_requested_by_admin_id: $auth.id
                pending_closure_requested_at         : $now_ts
                pending_closure_reason               : $reason
              }
            } as $edited_user
          
            var.update $updated_user {
              value = $edited_user
            }
          
            var.update $strike_outcome {
              value = "pending_closure"
            }
          }
        
          else {
            var.update $strike_outcome {
              value = "already_closed"
            }
          }
        }
      }
    }
  
    db.add feud_moderation_log {
      data = {
        admin_id      : $auth.id
        feud_id       : $updated_feud.id
        seller_user_id: $seller.id
        action        : "remove_and_flag"
        note          : $reason
      }
    } as $log
  
    var $out {
      value = {
        success: true
        data   : {
          feud          : $updated_feud
          seller_user   : $updated_user
          strike_outcome: $strike_outcome
          email_result  : $email_result
        }
        error  : null
      }
    }
  }

  response = $out
  guid = "AxyLMp9fAXWSsz2DUDsZ7gNAWsk"
}