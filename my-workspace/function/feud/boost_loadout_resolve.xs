//  Which boosts a player may use in their attempts: the two they picked from
//  "Browse more boosts", or the game's two free defaults until they pick.
//  Returns the game's enabled catalogue alongside, so callers that need both
//  make one call.
//
//  A full loadout is two boosts, or every boost the game has when it has
//  fewer. A stored pick that is no longer an enabled boost of the game is
//  dropped, and a loadout left short falls back to the defaults whole, so a
//  boost being switched off never leaves a player holding just one.
//
//  Defaults are the rows flagged free_default; a game that hasn't flagged
//  enough is topped up from the front of the catalogue.
function "feud/boost_loadout_resolve" {
  input {
    int feud_id
    int feud_player_id
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud

    db.get feud_player {
      field_name = "id"
      field_value = $input.feud_player_id
    } as $player

    var $catalogue {
      value = []
    }

    conditional {
      if ($feud != null) {
        db.query boost_type {
          where = $db.boost_type.game_id == $feud.game_id && $db.boost_type.enabled == true
          sort = {boost_type.sort_order: "asc"}
          return = {type: "list"}
        } as $rows

        var.update $catalogue {
          value = $rows
        }
      }
    }

    var $size {
      value = 2
    }

    conditional {
      if (($catalogue|count) < 2) {
        var.update $size {
          value = $catalogue|count
        }
      }
    }

    // Flagged defaults first, in catalogue order.
    var $defaults {
      value = []
    }

    foreach ($catalogue) {
      each as $row {
        conditional {
          if (($row.free_default|first_notnull:false) == true && ($defaults|count) < $size) {
            array.push $defaults {
              value = $row.boost_key
            }
          }
        }
      }
    }

    // Then, only if the game flagged fewer than it needs, the front of the
    // catalogue.
    foreach ($catalogue) {
      each as $row {
        var $already_default {
          value = false
        }

        foreach ($defaults) {
          each as $d {
            conditional {
              if ($d == $row.boost_key) {
                var.update $already_default {
                  value = true
                }
              }
            }
          }
        }

        conditional {
          if ($already_default == false && ($defaults|count) < $size) {
            array.push $defaults {
              value = $row.boost_key
            }
          }
        }
      }
    }

    // The player's own picks, kept only while each is still an enabled boost
    // of this game, and never twice.
    var $stored {
      value = null
    }

    conditional {
      if ($player != null) {
        var.update $stored {
          value = $player.boost_loadout
        }
      }
    }

    var $picks {
      value = []
    }

    conditional {
      if ($stored != null) {
        foreach ($stored) {
          each as $key {
            var $offered {
              value = false
            }

            foreach ($catalogue) {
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

            foreach ($picks) {
              each as $p {
                conditional {
                  if ($p == $key) {
                    var.update $repeated {
                      value = true
                    }
                  }
                }
              }
            }

            conditional {
              if ($offered && $repeated == false && ($picks|count) < $size) {
                array.push $picks {
                  value = $key
                }
              }
            }
          }
        }
      }
    }

    var $picked {
      value = $size > 0 && ($picks|count) == $size
    }

    var $loadout {
      value = $defaults
    }

    conditional {
      if ($picked) {
        var.update $loadout {
          value = $picks
        }
      }
    }
  }

  response = {
    catalogue: $catalogue
    loadout  : $loadout
    defaults : $defaults
    size     : $size
    picked   : $picked
  }
  guid = "OXl1u9h0ZYMMpdJJcz0NoeH-KIc"
}
