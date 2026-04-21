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
  
    // Allow resolution if feud is still marked active, or already auto-completed but no winner recorded yet
    precondition (($feud.status == "active") || ($feud.status == "completed" && $feud.winner_feud_player_id == null)) {
      error_type = "inputerror"
      error = "Feud is not eligible for resolution"
    }
  
    // Block re-resolution if a winner is already assigned (idempotency hard stop)
    precondition ($feud.winner_feud_player_id == null) {
      error_type = "inputerror"
      error = "Winner has already been resolved for this feud"
    }
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    var $end_ms {
      value = $feud.end_time|to_ms
    }
  
    precondition ($end_ms != null && $now_ms >= $end_ms) {
      error_type = "inputerror"
      error = "Feud has not reached its end time"
    }
  
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.status == "paid" && $db.feud_entry.best_time_ms != null
      sort = {feud_entry.best_time_ms: "asc"}
      return = {type: "list"}
    } as $entries
  
    var $winner_entry {
      value = $entries|first
    }
  
    var $winner_player {
      value = null
    }
  
    conditional {
      if ($winner_entry != null) {
        db.get feud_player {
          field_name = "id"
          field_value = $winner_entry.feud_player_id
        } as $winner_player
      }
    }
  
    var $winner_id {
      value = $winner_entry == null ? null : $winner_entry.feud_player_id
    }
  
    conditional {
      if ($winner_entry == null) {
        db.edit feud {
          field_name = "id"
          field_value = $feud.id
          data = {status: "completed"}
        } as $feud
      }
    
      else {
        db.edit feud {
          field_name = "id"
          field_value = $feud.id
          data = {
            status               : "completed"
            winner_feud_player_id: $winner_id
            winner_time_ms       : $winner_entry.best_time_ms
          }
        } as $feud
      }
    }
  
    // Build standings with rank numbers
    var $ranked_results {
      value = []
    }
  
    var $position {
      value = 1
    }
  
    foreach ($entries) {
      each as $row {
        db.get feud_player {
          field_name = "id"
          field_value = $row.feud_player_id
        } as $fp
      
        array.push $ranked_results {
          value = {
            rank              : $position
            feud_id           : $row.feud_id
            entry_id          : $row.id
            best_time_ms      : $row.best_time_ms
            feud_player_id    : $row.feud_player_id
            username          : $fp.username
            full_name         : $fp.full_name
            email             : $fp.email
            address           : $fp.address
            phone             : $fp.phone
            referral_code     : $fp.referral_code
            referrer_code_used: $fp.referrer_code_used
          }
        }
      
        var.update $position {
          value = $position + 1
        }
      }
    }
  
    // Persist winner row if missing
    var $winner_details {
      value = null
    }
  
    conditional {
      if ($winner_entry != null) {
        db.query winner {
          where = $db.winner.feud_id == $input.feud_id && $db.winner.feud_player_id == $winner_id
          return = {type: "list"}
        } as $existing_win
      
        conditional {
          if (($existing_win|count) == 0) {
            db.add winner {
              data = {
                feud_id       : $input.feud_id
                feud_slug     : $feud.slug
                feud_id_int   : $input.feud_id
                feud_player_id: $winner_id
                rank          : 1
                best_time_ms  : $winner_entry.best_time_ms
                full_name     : $winner_player.full_name
                email         : $winner_player.email
                address       : $winner_player.address
                phone         : $winner_player.phone
                username      : $winner_player.username
              }
            } as $winner_record
          }
        }
      
        var.update $winner_details {
          value = {
            feud_id           : $input.feud_id
            feud_player_id    : $winner_id
            rank              : 1
            best_time_ms      : $winner_entry.best_time_ms
            username          : $winner_player.username
            full_name         : $winner_player.full_name
            email             : $winner_player.email
            address           : $winner_player.address
            phone             : $winner_player.phone
            referral_code     : $winner_player.referral_code
            referrer_code_used: $winner_player.referrer_code_used
          }
        }
      }
    }
  
    // Update player statuses: winner -> "winner", others -> "disqualified"
    foreach ($entries) {
      each as $row {
        db.edit feud_player {
          field_name = "id"
          field_value = $row.feud_player_id
          data = {
            status: ($row.feud_player_id == $winner_id) ? "winner" : "disqualified"
          }
        } as $fp_update
      }
    }
  
    // Fallback: if no winner was derived from entries but a winner record exists, surface it
    conditional {
      if ($winner_details == null) {
        db.query winner {
          where = $db.winner.feud_id == $input.feud_id
          sort = {created_at: "asc"}
          return = {type: "list"}
        } as $existing_win_rows
      
        var $first_win {
          value = $existing_win_rows|first
        }
      
        conditional {
          if ($first_win != null) {
            db.get feud_player {
              field_name = "id"
              field_value = $first_win.feud_player_id
            } as $fp
          
            // Backfill feud slug on winner row when missing
            conditional {
              if ($first_win.feud_slug == null && $feud.slug != null) {
                db.edit winner {
                  field_name = "id"
                  field_value = $first_win.id
                  data = {feud_slug: $feud.slug}
                } as $win_slug_update
              }
            }
          
            // Backfill feud winner fields when a manual winner row exists
            conditional {
              if ($feud.winner_feud_player_id == null) {
                db.edit feud {
                  field_name = "id"
                  field_value = $feud.id
                  data = {
                    status               : "completed"
                    winner_feud_player_id: $first_win.feud_player_id
                    winner_time_ms       : $first_win.best_time_ms
                  }
                } as $feud
              }
            }
          
            var.update $winner_details {
              value = {
                feud_id           : $first_win.feud_id
                feud_slug         : $feud.slug
                feud_player_id    : $first_win.feud_player_id
                rank              : $first_win.rank
                best_time_ms      : $first_win.best_time_ms
                username          : $fp.username
                full_name         : $fp.full_name
                email             : $fp.email
                address           : $fp.address
                phone             : $fp.phone
                referral_code     : $fp.referral_code
                referrer_code_used: $fp.referrer_code_used
              }
            }
          }
        }
      }
    }
  }

  response = {
    feud     : $feud
    winner   : $winner_details
    standings: $ranked_results
  }

  guid = "vNnweiqeluXyReNQfIYVo3-1TWA"
}