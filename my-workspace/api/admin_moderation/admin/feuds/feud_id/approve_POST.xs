// Approve a feud moderation decision
query "admin/feuds/{feud_id}/approve" verb=POST {
  api_group = "Admin Moderation"
  auth = "feud_admin"

  input {
    int feud_id filters=min:1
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
  
    var $now_ts {
      value = "now"|to_timestamp
    }
  
    db.edit feud {
      field_name = "id"
      field_value = $feud.id
      data = {
        moderation_status   : "approved"
        reviewed_at         : $now_ts
        reviewed_by_admin_id: $auth.id
      }
    } as $updated_feud
  
    db.add feud_moderation_log {
      data = {
        admin_id      : $auth.id
        feud_id       : $updated_feud.id
        seller_user_id: $updated_feud.user_id
        action        : "approve"
        note          : null
      }
    } as $log
  
    var $out {
      value = {
        success: true
        data   : {feud: $updated_feud}
        error  : null
      }
    }
  }

  response = $out
  guid = "sbE6F-VX-6W1cKLriZlkLma8mCQ"
}