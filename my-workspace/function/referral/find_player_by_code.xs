// The player in this feud whose referral code (their username) matches `code`,
// ignoring case, or null. Disqualified players' codes don't count.
function "referral/find_player_by_code" {
  input {
    int feud_id
    text code? filters=trim
  }

  stack {
    var $wanted {
      value = (($input.code|first_notnull:"")|to_text)|trim|to_lower
    }

    var $match {
      value = null
    }

    conditional {
      if ($wanted != "") {
        db.query feud_player {
          where = $db.feud_player.feud_id == $input.feud_id
          output = ["id", "username", "referral_code", "status"]
          return = {type: "list"}
        } as $candidates

        foreach ($candidates) {
          each as $c {
            var $c_username {
              value = (($c.username|first_notnull:"")|to_text)|trim|to_lower
            }

            var $c_code {
              value = (($c.referral_code|first_notnull:"")|to_text)|trim|to_lower
            }

            // One comparison per conditional: combining filter chains with ||
            // in one expression has silently evaluated false here before.
            var $hit {
              value = false
            }

            conditional {
              if ($c_username == $wanted) {
                var.update $hit {
                  value = true
                }
              }
            }

            conditional {
              if ($c_code == $wanted) {
                var.update $hit {
                  value = true
                }
              }
            }

            conditional {
              if ($hit && $match == null && $c.status != "disqualified") {
                var.update $match {
                  value = $c
                }
              }
            }
          }
        }
      }
    }
  }

  response = $match
  guid = "9AJF1xBYTFgG-J33celSAnmJRYg"
}
