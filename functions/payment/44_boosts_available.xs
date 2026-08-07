// Platform-wide kill switch for Boosts.
//
// Distinct from game_library.boost_enabled and boost_type.enabled, which decide
// whether a boost EXISTS for a game. This decides whether an existing boost can
// currently be bought or spent — the catalogue keeps loading either way, so the
// buttons stay visible and simply go dead.
//
// Fail-safe by design: only an explicit opt-in unlocks. An unset environment
// variable reads as an empty string, which is not "true", so boosts stay locked
// until someone deliberately turns them on. Getting this backwards would sell
// boosts during a window where they are supposed to be unavailable.
//
// To re-enable everywhere: set BOOSTS_AVAILABLE to "true" in the Xano
// environment.
//
// To re-enable for a single feud while the platform stays locked, list its id
// in BOOSTS_AVAILABLE_FEUD_IDS, e.g. "43" or "43,57". Callers that pass no
// feud_id only ever see the platform-wide answer, so the allowlist can never
// widen a check that isn't scoped to a feud.
function "payment/boosts_available" {
  input {
    int feud_id?=0
  }

  stack {
    var $raw {
      value = ($env.BOOSTS_AVAILABLE|first_notnull:"")|to_text|to_lower
    }

    var $available {
      value = $raw == "true" || $raw == "1" || $raw == "yes"
    }

    conditional {
      if ($available != true && $input.feud_id > 0) {
        var $allow_raw {
          value = ($env.BOOSTS_AVAILABLE_FEUD_IDS|first_notnull:"")|to_text
        }

        var $allow_ids {
          value = $allow_raw|split:","
        }

        var $wanted {
          value = $input.feud_id|to_text
        }

        foreach ($allow_ids) {
          each as $allow_id {
            var $candidate {
              value = ($allow_id|to_text)|trim
            }

            conditional {
              if ($candidate == $wanted) {
                var.update $available {
                  value = true
                }
              }
            }
          }
        }
      }
    }
  }

  response = $available
  guid = "gBPlMVW2OwKE3CH6nLRL58f8iGw"
}
