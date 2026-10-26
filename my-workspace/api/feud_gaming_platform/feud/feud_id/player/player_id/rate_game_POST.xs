// A registered player rates the feud's game from 1 to 5 stars. One rating per
// person (by email) per game; rating again replaces it. Keeps the game's
// rating_count / rating_sum / rating_avg in step.
query "feud/{feud_id}/player/{player_id}/rate_game" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token? filters=trim
    int stars filters=min:1|max:5
  }

  stack {
    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player

    precondition ($player != null) {
      error_type = "notfound"
      error = "Player not found"
    }

    // A null column would otherwise poison the whole expression to null rather than false.
    var $authed {
      value = $player.feud_id == $input.feud_id && ($player.session_token|first_notnull:"") != "" && $player.session_token == $input.player_token
    }

    precondition ($authed) {
      error_type = "accessdenied"
      error = "Your session has expired. Log in again to rate this game."
    }

    precondition ($player.status != "disqualified") {
      error_type = "accessdenied"
      error = "Disqualified players can't rate games."
    }

    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud

    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found"
    }

    precondition (($feud.game_id|first_notnull:0) > 0) {
      error_type = "inputerror"
      error = "This feud has no game to rate."
    }

    function.run "utils/rate_limit_check" {
      input = {
        key           : "game_rating_hour:" ~ $player.id
        max_requests  : 30
        window_seconds: 3600
      }
    } as $hour_check

    var $rater_email {
      value = (($player.email|first_notnull:"")|to_text)|trim|to_lower
    }

    // Legacy rows without an email still get one rating each.
    conditional {
      if ($rater_email == "") {
        var.update $rater_email {
          value = "player:" ~ $player.id
        }
      }
    }

    var $rating_sum {
      value = 0
    }

    var $rating_count {
      value = 0
    }

    var $rating_avg {
      value = 0
    }

    // Read-modify-write of the game's totals, so two players rating at once
    // can't overwrite each other's update.
    db.transaction {
      stack {
        db.get game_library {
          field_name = "id"
          field_value = $feud.game_id
        } as $game

        precondition ($game != null) {
          error_type = "notfound"
          error = "Game not found"
        }

        db.query game_rating {
          where = $db.game_rating.game_id == $game.id && $db.game_rating.rater_email == $rater_email
          return = {type: "single"}
        } as $existing

        var.update $rating_sum {
          value = $game.rating_sum|first_notnull:0
        }

        var.update $rating_count {
          value = $game.rating_count|first_notnull:0
        }

        conditional {
          if ($existing == null) {
            db.add game_rating {
              data = {
                game_id       : $game.id
                feud_id       : $feud.id
                feud_player_id: $player.id
                rater_email   : $rater_email
                stars         : $input.stars
              }
            } as $_added

            var.update $rating_sum {
              value = $rating_sum + $input.stars
            }

            var.update $rating_count {
              value = $rating_count + 1
            }
          }

          else {
            db.edit game_rating {
              field_name = "id"
              field_value = $existing.id
              data = {
                feud_id       : $feud.id
                feud_player_id: $player.id
                stars         : $input.stars
                updated_at    : "now"|to_timestamp
              }
            } as $_edited

            var.update $rating_sum {
              value = $rating_sum - $existing.stars + $input.stars
            }
          }
        }

        conditional {
          if ($rating_count > 0) {
            var.update $rating_avg {
              value = ($rating_sum / $rating_count)|round:2
            }
          }
        }

        db.edit game_library {
          field_name = "id"
          field_value = $game.id
          data = {
            rating_sum  : $rating_sum
            rating_count: $rating_count
            rating_avg  : $rating_avg
          }
        } as $_game
      }
    }
  }

  response = {
    stars       : $input.stars
    rating_avg  : $rating_avg
    rating_count: $rating_count
  }
  guid = "JBAkQzdBMmx5SxtetsXcCcWP4XA"
}
