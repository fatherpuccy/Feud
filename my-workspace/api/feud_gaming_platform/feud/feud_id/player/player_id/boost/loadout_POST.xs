//  Save the two boosts a player picked in "Browse more boosts". Only those two
//  can be fired in their attempts (activate enforces it) and only those two
//  are in their combo.
//
//  Picking a boost for the first time starts its free clock: a delta-0
//  "loadout_pick" ledger row that feud/boost_grant_renewal treats like a
//  grant, so 72 hours later it tops that boost up to 2 for free. Written only
//  when the boost has never been picked or granted before, so swapping a
//  boost out and back in never restarts its clock.
query "feud/{feud_id}/player/{player_id}/boost/loadout" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token filters=trim|min:1

    // The boost_keys picked, e.g. ["golden", "rails"]
    json boost_keys
  }

  stack {
    function.run "utils/rate_limit_check" {
      input = {
        key           : "boost_loadout:" ~ ($input.player_id|to_text)
        max_requests  : 30
        window_seconds: 300
      }
    } as $_rl

    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player

    precondition ($player != null && $player.feud_id == $input.feud_id && ($player.session_token|first_notnull:"") != "" && $player.session_token == $input.player_token) {
      error_type = "unauthorized"
      error = "Invalid or missing player session token"
    }

    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud

    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found"
    }

    db.get game_library {
      field_name = "id"
      field_value = $feud.game_id
    } as $game

    precondition ($game.boost_enabled|first_notnull:false) {
      error_type = "inputerror"
      error = "This game does not support Boost"
    }

    function.run "feud/boost_loadout_resolve" {
      input = {
        feud_id       : $input.feud_id
        feud_player_id: $input.player_id
      }
    } as $resolved

    // Every key sent must be a boost this game offers, and none twice.
    var $chosen {
      value = []
    }

    var $unknown {
      value = 0
    }

    conditional {
      if ($input.boost_keys != null) {
        foreach ($input.boost_keys) {
          each as $raw_key {
            var $key {
              value = (($raw_key|first_notnull:"")|to_text)|trim
            }

            var $offered {
              value = false
            }

            foreach ($resolved.catalogue) {
              each as $row {
                conditional {
                  if ($row.boost_key == $key) {
                    var.update $offered {
                      value = true
                    }
                  }
                }
              }
            }

            var $repeated {
              value = false
            }

            foreach ($chosen) {
              each as $c {
                conditional {
                  if ($c == $key) {
                    var.update $repeated {
                      value = true
                    }
                  }
                }
              }
            }

            conditional {
              if ($offered == false) {
                var.update $unknown {
                  value = $unknown + 1
                }
              }

              elseif ($repeated == false) {
                array.push $chosen {
                  value = $key
                }
              }
            }
          }
        }
      }
    }

    precondition ($unknown == 0) {
      error_type = "inputerror"
      error = "That boost isn't available for this game"
    }

    precondition (($chosen|count) == $resolved.size) {
      error_type = "inputerror"
      error = "Pick exactly " ~ ($resolved.size|to_text) ~ " boosts"
    }

    db.edit feud_player {
      field_name = "id"
      field_value = $input.player_id
      data = {boost_loadout: $chosen}
    } as $_saved

    foreach ($chosen) {
      each as $key {
        db.query feud_boost_ledger {
          where = $db.feud_boost_ledger.feud_player_id == $input.player_id && $db.feud_boost_ledger.boost_key == $key && ($db.feud_boost_ledger.reason == "welcome_grant" || $db.feud_boost_ledger.reason == "free_renewal" || $db.feud_boost_ledger.reason == "loadout_pick")
          return = {type: "count"}
        } as $clock_rows

        conditional {
          if ($clock_rows < 1) {
            function.run "payment/boost_get_wallet" {
              input = {
                feud_id       : $input.feud_id
                feud_player_id: $input.player_id
                boost_key     : $key
              }
            } as $wallet

            db.add feud_boost_ledger {
              data = {
                feud_id       : $input.feud_id
                feud_player_id: $input.player_id
                boost_key     : $key
                delta         : 0
                reason        : "loadout_pick"
                note          : "First picked; 2 free arrive 72 hours later"
                balance_after : $wallet.balance|first_notnull:0
              }
            } as $_clock
          }
        }
      }
    }
  }

  response = {loadout: $chosen}
  guid = "absyNIkmseczlSGcNZmZeakmdt0"
}
