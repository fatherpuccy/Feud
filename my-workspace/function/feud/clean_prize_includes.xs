// Cleans the "Includes" list a host enters for a prize: trimmed text entries,
// blanks dropped, at most 50. Returns [] for a missing list.
function "feud/clean_prize_includes" {
  input {
    json entries?
  }

  stack {
    var $clean {
      value = []
    }

    conditional {
      if ($input.entries != null) {
        foreach ($input.entries) {
          each as $entry {
            var $text {
              value = (($entry|first_notnull:"")|to_text)|trim
            }

            conditional {
              if ($text != "" && ($clean|count) < 50) {
                array.push $clean {
                  value = $text
                }
              }
            }
          }
        }
      }
    }
  }

  response = $clean
  guid = "oQdeVS8bj3GE9TsAsQz8XLYmkWg"
}
