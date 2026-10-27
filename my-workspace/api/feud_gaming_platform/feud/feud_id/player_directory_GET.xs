// Usernames (and profile pictures) of every player registered for a feud, so
// the sign-up form can suggest real players for the referral code instead of
// relying on a typed name. Public: usernames already appear on the leaderboard
// and in comments. Disqualified players are left out, as their codes don't work.
query "feud/{feud_id}/player_directory" verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
  }

  stack {
    db.query feud_player {
      where = $db.feud_player.feud_id == $input.feud_id
      sort = {feud_player.username: "asc"}
      output = ["id", "username", "profile_picture", "status"]
      return = {type: "list"}
    } as $rows

    var $players {
      value = []
    }

    foreach ($rows) {
      each as $row {
        var $name {
          value = (($row.username|first_notnull:"")|to_text)|trim
        }

        conditional {
          if ($name != "" && $row.status != "disqualified") {
            array.push $players {
              value = {
                id             : $row.id
                username       : $name
                profile_picture: $row.profile_picture
              }
            }
          }
        }
      }
    }
  }

  response = $players
  guid = "mCAcHq3tMAWZXkK_fwXWG5tEYtM"
}
