//  Whether a feud is open to a visitor in `country`. A feud with no
//  allowed_countries is open everywhere. An unknown country ("") is let
//  through, so a failed location lookup never hides a feud.
function "geo/feud_visible" {
  input {
    json allowed_countries?
    text country?
  }

  stack {
    var $country {
      value = (($input.country|first_notnull:"")|to_text)|trim
    }

    var $visible {
      value = true
    }

    conditional {
      if ($input.allowed_countries != null && $country != "") {
        var $listed {
          value = $input.allowed_countries|count
        }

        conditional {
          if ($listed > 0) {
            var.update $visible {
              value = false
            }

            foreach ($input.allowed_countries) {
              each as $allowed {
                conditional {
                  if ((($allowed|first_notnull:"")|to_text) == $country) {
                    var.update $visible {
                      value = true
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

  response = {visible: $visible}
  guid = "sEqbHdEROSCkZpAjODEnd3_WssE"
}
