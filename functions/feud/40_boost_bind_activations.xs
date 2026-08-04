// Attach each spent boost to the run it was spent in.
//
// An activation row is written the moment a player fires a boost. The attempt
// row lands when that run finishes. This binds the two using server clocks
// only: an unbound activation belongs to the first attempt that player submits
// at or after the moment they activated. Two boosts fired in the same run both
// bind to that run's attempt.
//
// Deliberately derived rather than reported. The client is never asked "was
// this run boosted?", so a player cannot suppress their own star by dropping a
// request, tampering with a payload, or blocking a call in devtools.
//
// Known bias: if a player fires a boost and abandons the run without
// submitting, that activation binds to their next completed run instead. That
// over-discloses (a star on a run that wasn't boosted) rather than
// under-discloses, which is the correct direction for a fairness marker.
function "feud/boost_bind_activations" {
  input {
    int feud_id
  }

  stack {
    // "Unbound" has to test for 0 as well as null: Xano materialises an unset
    // int column as 0, not null, so an `== null` test here matches nothing and
    // the binding silently never runs.
    db.query feud_boost_activation {
      where = $db.feud_boost_activation.feud_id == $input.feud_id && ($db.feud_boost_activation.attempt_id == null || $db.feud_boost_activation.attempt_id == 0)
      sort = {feud_boost_activation.activated_at: "asc"}
      return = {type: "list"}
    } as $pending

    var $bound_count {
      value = 0
    }

    foreach ($pending) {
      each as $activation {
        db.query feud_attempt {
          where = $db.feud_attempt.feud_id == $input.feud_id && $db.feud_attempt.feud_player_id == $activation.feud_player_id && $db.feud_attempt.submitted_at >= $activation.activated_at
          sort = {feud_attempt.submitted_at: "asc"}
          return = {type: "list"}
        } as $candidate_attempts

        var $attempt {
          value = $candidate_attempts|first
        }

        conditional {
          if ($attempt != null) {
            db.edit feud_boost_activation {
              field_name = "id"
              field_value = $activation.id
              data = {
                attempt_id: $attempt.id
                bound_at  : "now"|to_timestamp
              }
            } as $_bound

            var.update $bound_count {
              value = $bound_count + 1
            }
          }
        }
      }
    }
  }

  response = {bound: $bound_count, pending: $pending|count}
  guid = "frNhvKbSvXCGYplZrEg8xSwHwEA"
}
