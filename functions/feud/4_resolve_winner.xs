// Resolve the single winner for a feud after it ends
function "feud/resolve_winner" {
  input {
    // Feud id to resolve
    int feud_id
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }
  
    precondition ($feud.status == "active" || $feud.status == "ended") {
      error_type = "inputerror"
      error = "Feud is not eligible for resolution"
    }
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $end_ms {
      value = $feud.end_time|to_ms
    }
  
    precondition ($end_ms != null && $now_ms >= $end_ms) {
      error_type = "inputerror"
      error = "Feud has not ended"
    }
  
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.status == "paid" && $db.feud_entry.best_time_ms != null
      sort = {best_time_ms: "asc"}
      return = {type: "list"}
    } as $entries
  
    var $winner_entry {
      value = $entries|first
    }
  
    conditional {
      if ($winner_entry == null) {
        db.edit feud {
          field_name = "id"
          field_value = $feud.id
          data = {status: "ended"}
        } as $feud
      }
    
      else {
        db.edit feud {
          field_name = "id"
          field_value = $feud.id
          data = {
            status        : "pending_confirmation"
            winner_user_id: $winner_entry.user_id
            winner_time_ms: $winner_entry.best_time_ms
          }
        } as $feud
      }
    }
  }

  response = $feud
}