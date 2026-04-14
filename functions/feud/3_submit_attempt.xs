// Submit a completion time and update best attempt for a paid entry
function "feud/submit_attempt" {
  input {
    // Feud id for the attempt
    int feud_id
  
    // Player id for the attempt (feud_player.id)
    int feud_player_id
  
    // Completion time in milliseconds
    int time_ms filters=min:1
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
  
    precondition ($feud.status == "active") {
      error_type = "inputerror"
      error = "Feud is not active"
    }
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $end_ms {
      value = $feud.end_time|to_ms
    }
  
    precondition ($end_ms == null || $now_ms <= $end_ms) {
      error_type = "inputerror"
      error = "Feud has ended"
    }
  
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.feud_player_id == $input.feud_player_id
      return = {type: "list"}
    } as $entries
  
    var $entry {
      value = $entries|first
    }
  
    // TEMP: auto-create a paid entry if none exists (testing without payment flow)
    conditional {
      if ($entry == null) {
        db.add feud_entry {
          data = {
            feud_id       : $input.feud_id
            feud_player_id: $input.feud_player_id
            status        : "paid"
          }
        } as $entry
      }
    }
  
    // TEMP: skip paid status check for testing
    // precondition ($entry.status == "paid") {
    //   error_type = "inputerror"
    //   error = "Entry is not paid"
    // }
  
    db.add feud_attempt {
      data = {
        feud_id       : $input.feud_id
        feud_player_id: $input.feud_player_id
        entry_id      : $entry.id
        time_ms       : $input.time_ms
      }
    } as $attempt
  
    var $current_best {
      value = $entry.best_time_ms|first_notnull:0
    }
  
    var $should_update_best {
      value = $current_best < 1 || $input.time_ms < $current_best
    }
  
    conditional {
      if ($should_update_best) {
        db.edit feud_entry {
          field_name = "id"
          field_value = $entry.id
          data = {
            best_time_ms   : $input.time_ms
            best_attempt_id: $attempt.id
          }
        } as $entry
      
        // Also update the player's score_time_ms to keep best score
        db.edit feud_player {
          field_name = "id"
          field_value = $input.feud_player_id
          data = {score_time_ms: $input.time_ms}
        } as $_player
      }
    }
  }

  response = $entry
}