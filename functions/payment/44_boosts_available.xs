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
// To re-enable: set BOOSTS_AVAILABLE to "true" in the Xano environment.
function "payment/boosts_available" {
  input {
  }

  stack {
    var $raw {
      value = ($env.BOOSTS_AVAILABLE|first_notnull:"")|to_text|to_lower
    }

    var $available {
      value = $raw == "true" || $raw == "1" || $raw == "yes"
    }
  }

  response = $available
  guid = "gBPlMVW2OwKE3CH6nLRL58f8iGw"
}
