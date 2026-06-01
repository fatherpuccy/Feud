// Submit a completion time and update best attempt for a paid entry
function "feud/submit_attempt" {
  input {
    // Feud id for the attempt
    int feud_id
  
    // Player id for the attempt (feud_player.id)
    int feud_player_id
  
    // Completion time in milliseconds
    int time_ms filters=min:1
  
    // Server-measured wall-clock ms since the game-start nonce was issued.
    // Null for legacy/host submissions that do not use the nonce flow.
    int server_elapsed_ms?
  
    // Anti-bot audit signals (server-recorded only).
    text client_ip?
    text user_agent?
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
  
    // --- Anti-bot: reject impossibly-fast completion times ---
    // Each game defines the fastest a real human could plausibly finish.
    // Falls back to a conservative global floor when the game has none set.
    db.get game_library {
      field_name = "id"
      field_value = $feud.game_id
    } as $game
  
    var $min_time_floor_ms {
      value = $game.min_time_ms|first_notnull:700
    }
  
    precondition ($input.time_ms >= $min_time_floor_ms) {
      error_type = "inputerror"
      error = "Submission rejected: completion time is too fast to be valid."
    }
  
    // --- Anti-bot: the session must have stayed open at least as long as the
    // reported play duration. Blocks "open session then instantly post a score"
    // bots. A small tolerance absorbs timer/network jitter. Skipped when the
    // submission does not carry a server-measured elapsed (host/legacy flows).
    conditional {
      if ($input.server_elapsed_ms != null) {
        var $elapsed_tolerance_ms {
          value = 750
        }
      
        var $min_required_elapsed_ms {
          value = $input.time_ms - $elapsed_tolerance_ms
        }
      
        precondition ($input.server_elapsed_ms >= $min_required_elapsed_ms) {
          error_type = "inputerror"
          error = "Submission rejected: reported time does not match actual play duration."
        }
      }
    }
  
    db.query feud_entry {
      where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.feud_player_id == $input.feud_player_id
      return = {type: "list"}
    } as $entries
  
    var $entry {
      value = $entries|first
    }

    // Auto-create a paid entry on the fly if one doesn't exist yet.
    // The platform is 100% free, so every player is granted access immediately.
    conditional {
      if ($entry == null) {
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
        feud_id          : $input.feud_id
        feud_player_id   : $input.feud_player_id
        entry_id         : $entry.id
        time_ms          : $input.time_ms
        client_ip        : $input.client_ip
        user_agent       : $input.user_agent
        server_elapsed_ms: $input.server_elapsed_ms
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
          data = {score_time_ms: $input.time_ms, prev_rank: $prev_rank_val}
        } as $_player

        // If this submission moved the player up past one or more other players,
        // update prev_rank on each displaced player so the leaderboard shows a
        // red down-arrow next to them on everyone's device.
        conditional {
          if ($prev_rank_val != null && $old_best_time != null) {
            db.query feud_entry {
              where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.best_time_ms != null && $db.feud_entry.best_time_ms < $input.time_ms && $db.feud_entry.id != $entry.id
              return = {type: "count"}
            } as $new_faster_count

            var $new_rank_val {
              value = $new_faster_count + 1
            }

            conditional {
              if ($new_rank_val < $prev_rank_val) {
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
                      data = {prev_rank: $disp_prev_rank}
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