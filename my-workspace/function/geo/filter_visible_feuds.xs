//  The feuds from a list that a visitor in `country` may see (see
//  geo/feud_visible). An unknown country ("") gets the list unchanged.
function "geo/filter_visible_feuds" {
  input {
    json feuds?
    text country?
  }

  stack {
    var $country {
      value = (($input.country|first_notnull:"")|to_text)|trim
    }

    var $visible {
      value = $input.feuds|first_notnull:[]
    }

    conditional {
      if ($country != "") {
        var.update $visible {
          value = []
        }

        foreach ($input.feuds|first_notnull:[]) {
          each as $f {
            function.run "geo/feud_visible" {
              input = {allowed_countries: $f.allowed_countries, country: $country}
            } as $check

            conditional {
              if ($check.visible) {
                array.push $visible {
                  value = $f
                }
              }
            }
          }
        }
      }
    }
  }

  response = $visible
  guid = "w-NqfxooscUmagnxvjK21SFCQQA"
}
