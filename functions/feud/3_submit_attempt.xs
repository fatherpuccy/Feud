// Submit a completion time. Every completed run becomes the entry's leaderboard time, faster or slower.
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
  
    precondition ($feud.is_free || $entry.status == "paid") {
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
  
    // Every completed run is now the player's leaderboard time, not just a
    // faster one. best_time_ms, best_attempt_id and score_time_ms keep their
    // names so the leaderboard endpoints, resolve_winner, boost_flags and the
    // marketplace all follow without a schema change, but they now hold the
    // most recent completed run, which may be slower than the one it replaces.
    var $old_time {
      value = $entry.best_time_ms|first_notnull:0
    }

    // The player's rank before this run replaces their time (1-based). Null on
    // a first run, when they were not on the board yet.
    var $prev_rank_val {
      value = null
    }

    conditional {
      if ($old_time > 0) {
        db.query feud_entry {
          where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.best_time_ms > 0 && $db.feud_entry.best_time_ms < $old_time && $db.feud_entry.id != $entry.id
          return = {type: "count"}
        } as $faster_before

        var.update $prev_rank_val {
          value = $faster_before + 1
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

    // score_time_ms is what resolve_winner and top_players rank by, and
    // prev_rank is what the leaderboard compares against for the arrows.
    db.edit feud_player {
      field_name = "id"
      field_value = $input.feud_player_id
      data = {score_time_ms: $input.time_ms, prev_rank: $prev_rank_val}
    } as $_player

    // Keep the rank arrows honest for everyone this run moved past, in either
    // direction. Only when the player was already ranked: a first run pushes
    // people down without arrows, exactly as before.
    conditional {
      if ($prev_rank_val != null) {
        db.query feud_entry {
          where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.best_time_ms > 0 && $db.feud_entry.best_time_ms < $input.time_ms && $db.feud_entry.id != $entry.id
          return = {type: "count"}
        } as $faster_after

        var $new_rank_val {
          value = $faster_after + 1
        }

        conditional {
          if ($new_rank_val < $prev_rank_val) {
            // Moved up: everyone between the new and old time drops one place.
            // Before this run they held ranks new_rank .. prev_rank - 1, and
            // that previous rank is what gives each of them a red down-arrow.
            db.query feud_entry {
              where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.best_time_ms > $input.time_ms && $db.feud_entry.best_time_ms < $old_time && $db.feud_entry.id != $entry.id
              sort = {best_time_ms: "asc"}
              return = {type: "list"}
            } as $pushed_down

            var $pushed_down_rank {
              value = $new_rank_val
            }

            foreach ($pushed_down) {
              each as $down_entry {
                db.edit feud_player {
                  field_name = "id"
                  field_value = $down_entry.feud_player_id
                  data = {prev_rank: $pushed_down_rank}
                } as $_pushed_down_player

                var.update $pushed_down_rank {
                  value = $pushed_down_rank + 1
                }
              }
            }
          }

          elseif ($new_rank_val > $prev_rank_val) {
            // Moved down: everyone between the old and new time climbs one
            // place. Before this run they held ranks prev_rank + 1 .. new_rank,
            // and that previous rank is what gives each of them a green up-arrow.
            db.query feud_entry {
              where = $db.feud_entry.feud_id == $input.feud_id && $db.feud_entry.best_time_ms > $old_time && $db.feud_entry.best_time_ms < $input.time_ms && $db.feud_entry.id != $entry.id
              sort = {best_time_ms: "asc"}
              return = {type: "list"}
            } as $pulled_up

            var $pulled_up_rank {
              value = $prev_rank_val + 1
            }

            foreach ($pulled_up) {
              each as $up_entry {
                db.edit feud_player {
                  field_name = "id"
                  field_value = $up_entry.feud_player_id
                  data = {prev_rank: $pulled_up_rank}
                } as $_pulled_up_player

                var.update $pulled_up_rank {
                  value = $pulled_up_rank + 1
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
