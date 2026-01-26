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
  
    precondition ($feud.status == "active") {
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
      error = "Feud has not reached its end time"
    }
  
    db.query feud_entry {
      join = {
        player_join: {
          table: "feud_player"
          where: $db.feud_entry.feud_player_id == $db.feud_player.id
        }
      }
    
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.status == "paid" && $db.feud_entry.best_time_ms != null
      sort = {feud_entry.best_time_ms: "asc"}
      eval = {
        feud_id           : $db.feud_entry.feud_id
        feud_player_id    : $db.feud_entry.feud_player_id
        entry_id          : $db.feud_entry.id
        best_time_ms      : $db.feud_entry.best_time_ms
        username          : $db.feud_player.username
        full_name         : $db.feud_player.full_name
        email             : $db.feud_player.email
        address           : $db.feud_player.address
        phone             : $db.feud_player.phone
        referral_code     : $db.feud_player.referral_code
        referrer_code_used: $db.feud_player.referrer_code_used
      }
    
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
          data = {status: "completed"}
        } as $feud
      }
    
      else {
        db.edit feud {
          field_name = "id"
          field_value = $feud.id
          data = {
            status               : "completed"
            winner_feud_player_id: $winner_entry.feud_player_id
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
        array.push $ranked_results {
          value = $row|set:"rank":$position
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
          where = $db.winner.feud_id == $input.feud_id && $db.winner.feud_player_id == $winner_entry.feud_player_id
          return = {type: "list"}
        } as $existing_win
      
        conditional {
          if (($existing_win|count) == 0) {
            db.add winner {
              data = {
                feud_id       : $input.feud_id
                feud_player_id: $winner_entry.feud_player_id
                rank          : 1
                best_time_ms  : $winner_entry.best_time_ms
                prize_amount  : null
                full_name     : $winner_entry.full_name
                email         : $winner_entry.email
                address       : $winner_entry.address
                phone         : $winner_entry.phone
                username      : $winner_entry.username
              }
            } as $winner_record
          }
        }
      
        var.update $winner_details {
          value = {
            feud_id           : $input.feud_id
            feud_player_id    : $winner_entry.feud_player_id
            rank              : 1
            best_time_ms      : $winner_entry.best_time_ms
            username          : $winner_entry.username
            full_name         : $winner_entry.full_name
            email             : $winner_entry.email
            address           : $winner_entry.address
            phone             : $winner_entry.phone
            referral_code     : $winner_entry.referral_code
            referrer_code_used: $winner_entry.referrer_code_used
          }
        }
      }
    }
  
    // Update player statuses: winner -> "winner", others -> "disqualified"
    var $winner_id {
      value = $winner_entry == null ? null : $winner_entry.feud_player_id
    }
  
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
          
            var.update $winner_details {
              value = {
                feud_id           : $first_win.feud_id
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
}