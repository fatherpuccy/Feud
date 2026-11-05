// Cleans the per-place "Includes" lists a host enters: one list per winning
// place, 1st first, each cleaned like feud/clean_prize_includes. Lists past
// the feud's number of winners are dropped. Returns [] for a missing value.
function "feud/clean_prize_includes_by_place" {
  input {
    json places?
    int winners_count?=1
  }

  stack {
    var $limit {
      value = ($input.winners_count|first_notnull:1)|to_int
    }

    var $clean {
      value = []
    }

    conditional {
      if ($input.places != null) {
        foreach ($input.places) {
          each as $place {
            conditional {
              if (($clean|count) < $limit) {
                function.run "feud/clean_prize_includes" {
                  input = {entries: $place}
                } as $entries

                array.push $clean {
                  value = $entries
                }
              }
            }
          }
        }
      }
    }
  }

  response = $clean
  guid = "z_wlsVcSgEh819dTgcx1aVQooio"
}
