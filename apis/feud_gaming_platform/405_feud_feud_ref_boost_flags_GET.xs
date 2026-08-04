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
    db.query feud_boost_activation {
      where = $db.feud_boost_activation.feud_id == $feud.id && $db.feud_boost_activation.attempt_id > 0
      return = {type: "list"}
    } as $bound_activations

    db.query feud_entry {
      where = $db.feud_entry.feud_id == $feud.id && $db.feud_entry.best_attempt_id > 0
      return = {type: "list"}
    } as $entries

    var $boosted_player_ids {
      value = []
    }

    foreach ($entries) {
      each as $entry {
        var $is_boosted {
          value = false
        }

        foreach ($bound_activations) {
          each as $activation {
            conditional {
              if ($activation.attempt_id == $entry.best_attempt_id) {
                var.update $is_boosted {
                  value = true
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
          }
        }
      }
    }
  }

  response = {
    feud_id           : $feud.id
    boosted_player_ids: $boosted_player_ids
  }
  guid = "Kg2SUj6p1rXhM8tfVKlNunmPqGc"
}
