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

    // For free feuds: auto-create a paid entry on the fly if one doesn't exist yet
    // (covers players who registered before the join_feud-on-register fix was deployed)
    conditional {
      if ($entry == null && $feud.is_free == true) {
        db.add feud_entry {
          data = {
            feud_id       : $input.feud_id
            feud_player_id: $input.feud_player_id
            status        : "paid"
          }
        } as $new_entry

        var.update $entry {
          value = $new_entry
        }
      }
    }

    precondition ($entry != null) {
      error_type = "inputerror"
      error = "No entry found. Please purchase an attempt first."
    }

    precondition ($feud.is_free == true || $entry.status == "paid") {
      error_type = "inputerror"
      error = "Entry is not paid"
    }
  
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
  
    // Capture the player's current rank before updating their best time
    var $prev_rank_val {
      value = null
    }

    // Preserve the player's previous best time before we overwrite $entry
    var $old_best_time {
      value = $entry.best_time_ms
    }
  
    conditional {
      if ($should_update_best) {
        // Count players with a faster time to determine current rank (1-based)
        conditional {
          if ($entry.best_time_ms != null) {
            db.query feud_entry {
              where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.best_time_ms != null && $db.feud_entry.best_time_ms < $entry.best_time_ms
              return = {type: "count"}
            } as $faster_count
          
            var.update $prev_rank_val {
              value = $faster_count + 1
            }
          }
        }
      
        db.edit feud_entry {
          field_name = "id"
          field_value = $entry.id
          data = {
            best_time_ms   : $input.time_ms
            best_attempt_id: $attempt.id
          }
        } as $entry
      
        // Also update the player's score_time_ms and persist prev_rank for cross-device rank change display
        db.edit feud_player {
          field_name = "id"
          field_value = $input.feud_player_id
          data = {
            score_time_ms: $input.time_ms
            prev_rank    : $prev_rank_val
          }
        } as $_player

        // If this submission moved the player up past one or more other players,
        // update prev_rank on each displaced player so the leaderboard shows a
        // red down-arrow next to them on everyone's device.
        conditional {
          if ($prev_rank_val != null && $old_best_time != null) {
            // Compute the submitting player's new rank (excluding self)
            db.query feud_entry {
              where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.best_time_ms != null && $db.feud_entry.best_time_ms < $input.time_ms && $db.feud_entry.id != $entry.id
              return = {type: "count"}
            } as $new_faster_count

            var $new_rank_val {
              value = $new_faster_count + 1
            }

            conditional {
              if ($new_rank_val < $prev_rank_val) {
                // Displaced players are those whose best_time_ms sits strictly
                // between the submitter's new time and old time. Each of them
                // dropped exactly one rank because of this submission.
                db.query feud_entry {
                  where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.best_time_ms != null && $db.feud_entry.best_time_ms > $input.time_ms && $db.feud_entry.best_time_ms < $old_best_time && $db.feud_entry.id != $entry.id
                  sort = {best_time_ms: "asc"}
                  return = {type: "list"}
                } as $displaced_entries

                var $disp_prev_rank {
                  value = $new_rank_val
                }

                foreach ($displaced_entries) {
                  each as $d {
                    db.edit feud_player {
                      field_name = "id"
                      field_value = $d.feud_player_id
                      data = {
                        prev_rank: $disp_prev_rank
                      }
                    } as $_displaced_player

                    var.update $disp_prev_rank {
                      value = $disp_prev_rank + 1
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  response = $entry
  guid = "LVx0x7zh7gQX0OcXiTelOgfI3Os"
}