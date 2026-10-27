// Whether a username is already used by any player in this feud, ignoring
// case and surrounding spaces. Usernames double as referral codes, which are
// matched without case, so "KPTA" and "kpta" must not both exist in one feud.
function "feud/username_taken" {
  input {
    int feud_id
    text username? filters=trim
  }

  stack {
    var $wanted {
      value = (($input.username|first_notnull:"")|to_text)|trim|to_lower
    }

    var $taken {
      value = false
    }

    conditional {
      if ($wanted != "") {
        db.query feud_player {
          where = $db.feud_player.feud_id == $input.feud_id
          output = ["id", "username"]
          return = {type: "list"}
        } as $players

        foreach ($players) {
          each as $p {
            var $name {
              value = (($p.username|first_notnull:"")|to_text)|trim|to_lower
            }

            conditional {
              if ($name == $wanted) {
                var.update $taken {
                  value = true
                }
              }
            }
          }
        }
      }
    }
  }

  response = $taken
  guid = "vXxnCq4ChD123vlNBfiJLSFSkMA"
}
