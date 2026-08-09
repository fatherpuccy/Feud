// Platform-wide kill switch for Boosts.
//
// Distinct from game_library.boost_enabled and boost_type.enabled, which decide
// whether a boost EXISTS for a game. This decides whether an existing boost can
// currently be bought or spent — the catalogue keeps loading either way, so the
// buttons stay visible and simply go dead.
//
// Default-open: boosts are available unless BOOSTS_AVAILABLE is explicitly set
// to "false", "0" or "no". This was originally default-closed, but the Xano CLI
// and Metadata API cannot write environment variables, so a fail-safe default
// meant the switch could only ever be reopened from the dashboard.
//
// To lock boosts everywhere: set BOOSTS_AVAILABLE to "false" in the Xano
// environment.
//
// To keep a single feud open while the platform is locked, list its id in
// BOOSTS_AVAILABLE_FEUD_IDS, e.g. "43" or "43,57". Callers that pass no
// feud_id only ever see the platform-wide answer, so the allowlist can never
// widen a check that isn't scoped to a feud.
function "payment/boosts_available" {
  input {
    int feud_id?=0
  }

  stack {
    var $raw {
      value = ($env.BOOSTS_AVAILABLE|first_notnull:"")|to_text|to_lower|trim
    }

    var $available {
      value = $raw != "false" && $raw != "0" && $raw != "no"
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
