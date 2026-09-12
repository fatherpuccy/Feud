// The Boosts this feud's game offers, each with the player's own balance.
//
// One call powers the whole buy panel and the in-game control strip: catalogue
// copy, pricing and balances arrive together, so the client never has to guess
// what exists or what it costs. All three ways of buying — a pack of one
// boost, the combo, the unlimited pass — are priced in this one response.
//
// Each boost's `balance` stays the literal wallet figure even while the
// player holds a live pass. A pass lifts the cap without touching the wallet,
// so reporting anything else here would leave the panel lying about what the
// player owns the moment the pass lapses. `unlimited.active` is the flag the
// client renders against.
//
// POST rather than GET so the session token stays out of URLs and access logs.
query "feud/{feud_id}/player/{player_id}/boost/balance" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token? filters=trim
  }

  stack {
    db.get feud_player {
      field_name = "id"
      field_value = $input.player_id
    } as $player

    // The catalogue is public knowledge — names and prices leak nothing — so a
    // stale token must not hide the whole panel. Only the player's own balance
    // needs a valid session; without one it simply reads 0.
    var $authed {
      value = $player != null && $player.feud_id == $input.feud_id && ($player.session_token|first_notnull:"") != "" && $player.session_token == $input.player_token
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

    // A null column or a missing game row would otherwise poison the whole
    // expression to null rather than false.
    var $boost_enabled {
      value = ($game.boost_enabled|first_notnull:false) == true
    }

    // Reported, not enforced, here. The catalogue still loads while locked so
    // the panel can show the boosts greyed out with a "coming soon" note
    // rather than making them vanish. Enforcement lives on activate and
    // checkout, which is where money and gameplay actually change hands.
    function.run "payment/boosts_available" {
      input = {
        feud_id: $input.feud_id
      }
    } as $boosts_open

    var $boosts_locked {
      value = $boosts_open != true
    }

    var $boosts {
      value = []
    }

    // Data-driven, like the boosts list below: a combo is never listed
    // per-game in code — see tables/46_boost_combo.xs — so this is whichever
    // single combo row (if any) is enabled for the feud's game. Null when
    // boosts aren't enabled for this game or no combo has been set up yet.
    var $combo_out {
      value = null
    }

    // Same shape and same reasoning for the Unlimited Boost Pass: one row per
    // game, catalogue-driven, null when the game has none enabled.
    var $pass_offer_out {
      value = null
    }

    // The player's own live pass, if any. Unlike the catalogue above this is
    // private, so it stays at "not active" for an unauthenticated read rather
    // than leaking whether a given player id holds one.
    var $pass_state_out {
      value = {
        active           : false
        expires_at       : null
        seconds_remaining: 0
      }
    }

    conditional {
      if ($authed == true) {
        function.run "payment/boost_pass_status" {
          input = {
            feud_id       : $input.feud_id
            feud_player_id: $input.player_id
          }
        } as $pass_status

        var.update $pass_state_out {
          value = {
            active           : $pass_status.active
            expires_at       : $pass_status.expires_at
            seconds_remaining: $pass_status.seconds_remaining
          }
        }
      }
    }

    conditional {
      if ($boost_enabled == true) {
        db.query boost_unlimited_pass {
          where = $db.boost_unlimited_pass.game_id == $feud.game_id && $db.boost_unlimited_pass.enabled == true
          return = {type: "single"}
        } as $pass_offer

        conditional {
          if ($pass_offer != null) {
            var.update $pass_offer_out {
              value = {
                pass_id       : $pass_offer.id
                name          : $pass_offer.name
                description   : $pass_offer.description
                duration_hours: $pass_offer.duration_hours|first_notnull:12|to_int
                price_cents   : $pass_offer.price_cents|first_notnull:0|to_int
                currency      : ($pass_offer.currency|first_notnull:"usd")|to_text|to_lower
              }
            }
          }
        }

        db.query boost_combo {
          where = $db.boost_combo.game_id == $feud.game_id && $db.boost_combo.enabled == true
          return = {type: "single"}
        } as $combo

        conditional {
          if ($combo != null) {
            var.update $combo_out {
              value = {
                combo_id           : $combo.id
                name               : $combo.name
                description        : $combo.description
                bundle_size        : $combo.bundle_size|first_notnull:0|to_int
                bundle_price_cents : $combo.bundle_price_cents|first_notnull:0|to_int
                currency           : ($combo.currency|first_notnull:"usd")|to_text|to_lower
              }
            }
          }
        }

        db.query boost_type {
          where = $db.boost_type.game_id == $feud.game_id && $db.boost_type.enabled == true
          sort = {boost_type.sort_order: "asc"}
          return = {type: "list"}
        } as $catalogue

        // Platform fallback for any catalogue row that left duration_ms unset.
        // An unset environment variable comes back as an empty string, and
        // ""|to_int is 0, so this needs an explicit floor.
        var $default_duration_ms {
          value = $env.BOOST_DURATION_MS|first_notnull:0|to_int
        }

        conditional {
          if ($default_duration_ms < 1) {
            var.update $default_duration_ms {
              value = 5000
            }
          }
        }

        foreach ($catalogue) {
          each as $boost {
            var $row_balance {
              value = 0
            }

            conditional {
              if ($authed == true) {
                function.run "payment/boost_get_wallet" {
                  input = {
                    feud_id       : $input.feud_id
                    feud_player_id: $input.player_id
                    boost_key     : $boost.boost_key
                  }
                } as $wallet

                var.update $row_balance {
                  value = $wallet.balance|first_notnull:0
                }
              }
            }

            var $row_duration_ms {
              value = $boost.duration_ms|first_notnull:0|to_int
            }

            conditional {
              if ($row_duration_ms < 1) {
                var.update $row_duration_ms {
                  value = $default_duration_ms
                }
              }
            }

            var $row_bundle_size {
              value = $boost.bundle_size|first_notnull:0|to_int
            }

            conditional {
              if ($row_bundle_size < 1) {
                var.update $row_bundle_size {
                  value = 4
                }
              }
            }

            array.push $boosts {
              value = {
                boost_key          : $boost.boost_key
                name               : $boost.name
                description        : $boost.description
                demo_video         : $boost.demo_video
                balance            : $row_balance
                bundle_size        : $row_bundle_size
                bundle_amount_cents: $boost.bundle_price_cents|first_notnull:0|to_int
                currency           : ($boost.currency|first_notnull:"usd")|to_text|to_lower
                duration_ms        : $row_duration_ms
                sort_order         : $boost.sort_order|first_notnull:0
              }
            }
          }
        }
      }
    }
  }

  response = {
    boost_enabled  : $boost_enabled
    boosts_locked  : $boosts_locked
    session_valid  : $authed
    boosts         : $boosts
    combo          : $combo_out
    unlimited_pass : $pass_offer_out
    unlimited      : $pass_state_out
  }
  guid = "NxFzeFd89ZKvta2CyPCOoehsxjc"
}
