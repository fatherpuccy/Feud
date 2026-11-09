//  Cleans the countries a host limits a feud to: uppercase ISO 3166 alpha-2
//  codes ("QA"), each once. Anything that isn't a 2-letter code is dropped.
//  [] (open everywhere) for a missing or empty list.
function "feud/clean_allowed_countries" {
  input {
    json countries?
  }

  stack {
    var $clean {
      value = []
    }

    conditional {
      if ($input.countries != null) {
        foreach ($input.countries) {
          each as $entry {
            var $trimmed {
              value = (($entry|first_notnull:"")|to_text)|trim
            }

            var $code {
              value = $trimmed|to_upper
            }

            var $seen {
              value = false
            }

            foreach ($clean) {
              each as $existing {
                conditional {
                  if ($existing == $code) {
                    var.update $seen {
                      value = true
                    }
                  }
                }
              }
            }

            conditional {
              if (($code|strlen) == 2 && $seen == false && ($clean|count) < 260) {
                array.push $clean {
                  value = $code
                }
              }
            }
          }
        }
      }
    }
  }

  response = $clean
  guid = "U1QLPtGAsvtH8dncd_hRPb0-Hz8"
}
