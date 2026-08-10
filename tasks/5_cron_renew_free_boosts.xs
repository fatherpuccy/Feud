// Cron task: renew each player's free Boosts on their own personal 72-hour
// cadence (anchored to their last free grant, not a shared reset day).
// Runs every 6 hours so every player's cadence is honored within about a
// quarter-day of precision even though the sweep itself is a fixed interval.
//
// Renewal only continues for feuds that are still active — once a feud
// completes or is cancelled its players stop being swept. All the actual
// 72-hour / balance-below-2 eligibility logic lives in
// functions/feud/42_boost_grant_renewal.xs; this task just walks active
// feuds and their registered players and calls it per player.
task "cron/renew_free_boosts" {
  stack {
    db.query feud {
      where = $db.feud.status == "active"
      return = {type: "list"}
    } as $active_feuds

    var $players_checked {
      value = 0
    }

    var $failed_player_ids {
      value = []
    }

    foreach ($active_feuds) {
      each as $feud {
        db.query feud_player {
          where = $db.feud_player.feud_id == $feud.id && $db.feud_player.status == "registered"
          return = {type: "list"}
        } as $players

        foreach ($players) {
          each as $player {
            try_catch {
              try {
                function.run "feud/boost_grant_renewal" {
                  input = {
                    feud_id       : $feud.id
                    feud_player_id: $player.id
                  }
                } as $_renewal

                var.update $players_checked {
                  value = $players_checked + 1
                }
              }

              catch {
                array.push $failed_player_ids {
                  value = $player.id
                }
              }
            }
          }
        }
      }
    }

    var $out {
      value = {
        ok             : true
        feuds_checked  : $active_feuds|count
        players_checked: $players_checked
        failed_player_ids: $failed_player_ids
        run_at         : "now"|to_timestamp
      }
    }
  }

  schedule = [{starts_on: 2026-08-11 04:00:00+0000, freq: 21600}]
  tags = ["boost", "maintenance"]
  guid = "xWuAMlEpadAPgEMpYPq6Fu0QSXo"
}
