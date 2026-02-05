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
  
    var $current_status {
      value = $seller.moderation_status|first_notnull:"active"
    }
  
    var $flag_count {
      value = $seller.flag_count|first_notnull:0
    }
  
    var $strike_outcome {
      value = "none"
    }
  
    var $email_result {
      value = null
    }
  
    var $updated_user {
      value = $seller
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
      
        db.edit user {
          field_name = "id"
          field_value = $seller.id
          data = {
            flag_count       : $next_flag_count
            moderation_status: "closed"
            closed_at        : $now_ts
          }
        } as $edited_user
      
        var.update $updated_user {
          value = $edited_user
        }
      
        function.run "email/send_seller_closed_second_strike" {
          input = {
            user_id: $seller.id
            feud_id: $feud.id
            reason : $reason
          }
        } as $email_second
      
        var.update $email_result {
          value = $email_second
        }
      
        var.update $strike_outcome {
          value = "closed_second_strike"
        }
      }
    
      else {
        var.update $strike_outcome {
          value = "already_closed"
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
}