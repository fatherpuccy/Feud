// Which players on this feud's leaderboard set their best time on a boosted run.
//
// Public and unauthenticated, like the leaderboard itself. The answer is
// computed from server-owned rows only: the entry's best_attempt_id (written by
// submit_attempt) against activations bound by server timestamp. There is no
// request field a player could set or omit to change their own flag.
query "feud/{feud_ref}/boost_flags" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // Feud slug or id
    text feud_ref filters=trim|min:1
  }

  stack {
    function.run "feud/get_by_ref" {
      input = {ref: $input.feud_ref}
    } as $feud

    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found"
    }

    // Catch up any boosts that have been spent but not yet attached to a run.
    function.run "feud/boost_bind_activations" {
      input = {feud_id: $feud.id}
    } as $_bound

    // Positive-id tests rather than != null: an unset int column comes back as
    // 0 in Xano, and 0 != null is true, which would let unbound rows through.
    // Sorted oldest-first so the "last match wins" loop below is deterministic.
    //
    // Several activations can share one attempt: a boost fired on a run the
    // player then abandoned stays unbound and latches onto their next submitted
    // run. Those all predate the boost actually spent in the completed run, so
    // the newest activation on an attempt is the one that really applied to it.
    db.query feud_boost_activation {
      where = $db.feud_boost_activation.feud_id == $feud.id && $db.feud_boost_activation.attempt_id > 0
      sort = {feud_boost_activation.activated_at: "asc"}
      return = {type: "list"}
    } as $bound_activations

    db.query feud_entry {
      where = $db.feud_entry.feud_id == $feud.id && $db.feud_entry.best_attempt_id > 0
      return = {type: "list"}
    } as $entries

    var $boosted_player_ids {
      value = []
    }

    // Which boost was used, not just that one was, so the leaderboard can show
    // the matching icon rather than a generic star.
    var $boosted_players {
      value = []
    }

    foreach ($entries) {
      each as $entry {
        var $is_boosted {
          value = false
        }

        // Rows written before boost_key existed carry an empty key. They still
        // count as boosted — the client falls back to a generic icon — so the
        // flag and the key are tracked separately rather than inferring one
        // from the other.
        var $used_boost_key {
          value = ""
        }

        foreach ($bound_activations) {
          each as $activation {
            conditional {
              if ($activation.attempt_id == $entry.best_attempt_id) {
                var.update $is_boosted {
                  value = true
                }

                var.update $used_boost_key {
                  value = $activation.boost_key|first_notnull:""
                }
              }
            }
          }
        }

        conditional {
          if ($is_boosted == true) {
            array.push $boosted_player_ids {
              value = $entry.feud_player_id
            }

            array.push $boosted_players {
              value = ```
                {
                  feud_player_id: $entry.feud_player_id
                  boost_key     : $used_boost_key
                }
                ```
            }
          }
        }
      }
    }
  }

  response = {
    feud_id           : $feud.id
    boosted_player_ids: $boosted_player_ids
    boosted_players   : $boosted_players
  }
  guid = "Kg2SUj6p1rXhM8tfVKlNunmPqGc"
}
