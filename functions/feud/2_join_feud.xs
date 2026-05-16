// Create a pending entry for a user to join an active feud
function "feud/join_feud" {
  input {
    // Feud id to join
    int feud_id
  
    // Player id of the entrant (feud_player.id)
    int feud_player_id
  }

  stack {
    db.get feud_player {
      field_name = "id"
      field_value = $input.feud_player_id
    } as $player
  
    precondition ($player != null) {
      error_type = "inputerror"
      error = "Player not found"
    }
  
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }
  
    precondition ($player.feud_id == $input.feud_id) {
      error_type = "inputerror"
      error = "Player is not registered for this feud"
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
  
    // Fast early exit before acquiring any lock.
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.feud_player_id == $input.feud_player_id
      return = {type: "list"}
    } as $entries
  
    precondition (($entries|count) == 0) {
      error_type = "inputerror"
      error = "User already joined this feud"
    }
  
    // Re-check + insert inside a transaction to serialize concurrent join attempts
    // per (feud_id, feud_player_id). The DB unique constraint is the final safety net.
    db.transaction {
      stack {
        db.query feud_entry {
          where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.feud_player_id == $input.feud_player_id
          return = {type: "list"}
        } as $entries_locked
      
        precondition (($entries_locked|count) == 0) {
          error_type = "inputerror"
          error = "User already joined this feud"
        }
      
        db.add feud_entry {
          data = {
            feud_id       : $input.feud_id
            feud_player_id: $input.feud_player_id
            status        : "pending_payment"
          }
        } as $entry

        // Free feuds: immediately mark entry as paid (no purchase required)
        // and skip all referral processing
        conditional {
          if ($feud.is_free == true) {
            db.edit feud_entry {
              field_name = "id"
              field_value = $entry.id
              data = {
                status: "paid"
              }
            } as $entry
          }
        }
      }
    }
  }

  response = $entry
  guid = "2kFWcPZikXXRbB8vDAEmjt7qCNg"
}