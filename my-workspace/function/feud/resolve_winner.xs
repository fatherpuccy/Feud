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
  
    // Winner contact info is retained for 60 days after the feud ends, then purged.
    var $winner_purge_at {
      value = ($now_ms + 5184000000)|to_timestamp
    }
  
    // Skip end_time check for already-completed feuds (seller manually closed it)
    precondition ($feud.status == "completed" || ($end_ms != null && $now_ms >= $end_ms)) {
      error_type = "inputerror"
      error = "Feud has not reached its end time"
    }
  
    // Query feud_player.score_time_ms — the authoritative leaderboard source
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.score_time_ms != null && $db.feud_player.score_time_ms > 0
      sort = {feud_player.score_time_ms: "asc"}
      return = {type: "list"}
    } as $players
  
    var $winner_player {
      value = $players|first
    }
  
    var $winner_id {
      value = $winner_player == null ? null : $winner_player.id
    }
  
    // Host-configured number of winners: the top N players by fastest time all win
    var $winners_count {
      value = ($feud.winners_count|first_notnull:1)|to_int
    }
  
    conditional {
      if ($winners_count == null || $winners_count < 1) {
        var.update $winners_count {
          value = 1
        }
      }
    }
  
    conditional {
      if ($winner_player == null) {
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
            winner_time_ms       : $winner_player.score_time_ms
          }
        } as $feud
      }
    }
  
    // Build standings, persist the top `winners_count` players as winners,
    // and demote everyone below the cutoff
    var $ranked_results {
      value = []
    }
  
    var $winners_list {
      value = []
    }
  
    var $position {
      value = 1
    }
  
    foreach ($players) {
      each as $row {
        array.push $ranked_results {
          value = {
            rank          : $position
            feud_id       : $row.feud_id
            best_time_ms  : $row.score_time_ms
            feud_player_id: $row.id
            username      : $row.username
            full_name     : $row.full_name
            email         : $row.email
            phone         : $row.phone
          }
        }
      
        conditional {
          if ($position <= $winners_count) {
            db.query winner {
              where = $db.winner.feud_id == $input.feud_id && $db.winner.feud_player_id == $row.id
              return = {type: "list"}
            } as $existing_win
          
            conditional {
              if (($existing_win|count) == 0) {
                db.add winner {
                  data = {
                    feud_id       : $input.feud_id
                    feud_slug     : $feud.slug
                    feud_id_int   : $input.feud_id
                    feud_player_id: $row.id
                    rank          : $position
                    best_time_ms  : $row.score_time_ms
                    full_name     : $row.full_name
                    email         : $row.email
                    phone         : $row.phone
                    username      : $row.username
                    purge_at      : $winner_purge_at
                  }
                } as $winner_record
              }
            }
          
            array.push $winners_list {
              value = {
                feud_id       : $input.feud_id
                feud_player_id: $row.id
                rank          : $position
                best_time_ms  : $row.score_time_ms
                username      : $row.username
                full_name     : $row.full_name
                email         : $row.email
                phone         : $row.phone
              }
            }
          
            db.edit feud_player {
              field_name = "id"
              field_value = $row.id
              data = {status: "winner"}
            } as $fp_winner
          }
        
          else {
            db.edit feud_player {
              field_name = "id"
              field_value = $row.id
              data = {status: "disqualified"}
            } as $fp_loser
          }
        }
      
        var.update $position {
          value = $position + 1
        }
      }
    }
  
    var $winner_details {
      value = $winners_list|first
    }
  
    // Privacy: erase the contact info of every player who missed the winners cutoff.
    // Winner contact info is preserved here and on the winner rows for 60 days (purge_at).
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id && $db.feud_player.status != "winner"
      return = {type: "list"}
    } as $non_winner_players
  
    foreach ($non_winner_players) {
      each as $fp_row {
        db.edit feud_player {
          field_name = "id"
          field_value = $fp_row.id
          data = {
            full_name    : null
            email        : null
            phone        : null
            username     : null
            session_token: null
          }
        } as $fp_purged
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
          
            // Backfill the 60-day contact-info retention deadline when missing
            conditional {
              if ($first_win.purge_at == null) {
                db.edit winner {
                  field_name = "id"
                  field_value = $first_win.id
                  data = {purge_at: $winner_purge_at}
                } as $win_purge_update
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
                phone             : $fp.phone
                referral_code     : $fp.referral_code
                referrer_code_used: $fp.referrer_code_used
              }
            }
          }
        }
      }
    }
  
    conditional {
      if (($winners_list|count) == 0 && $winner_details != null) {
        array.push $winners_list {
          value = $winner_details
        }
      }
    }
  }

  response = {
    feud         : $feud
    winner       : $winner_details
    winners      : $winners_list
    winners_count: $winners_count
    standings    : $ranked_results
  }

  guid = "vNnweiqeluXyReNQfIYVo3-1TWA"
}