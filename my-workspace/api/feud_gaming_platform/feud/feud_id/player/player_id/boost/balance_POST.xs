//   The Boosts this feud's game offers, each with the player's own balance.
//  
//   One call powers the whole buy panel and the in-game control strip: catalogue
//   copy, pricing and balances arrive together, so the client never has to guess
//   what exists or what it costs. All three ways of buying — a pack of one
//   boost, the combo, the unlimited pass — are priced in this one response.
//  
//   Each boost's `balance` stays the literal wallet figure even while the
//   player holds a live pass. A pass lifts the cap without touching the wallet,
//   so reporting anything else here would leave the panel lying about what the
//   player owns the moment the pass lapses. `unlimited.active` is the flag the
//   client renders against.
//  
//   Players use two boosts at a time — their picks, or the game's two free
//   defaults until they pick (feud/boost_loadout_resolve). `boosts` lists just
//   those two unless `include_all` is set, which lists every boost the game
//   offers with `in_loadout` marking the two, for the "Browse more boosts"
//   window. The combo is named for, and credits, those two.
// 
//   POST rather than GET so the session token stays out of URLs and access logs.
query "feud/{feud_id}/player/{player_id}/boost/balance" verb=POST {
  api_group = "Feud Gaming Platform"

  input {
    int feud_id filters=min:1
    int player_id filters=min:1
    text player_token? filters=trim
  
    // List every boost the game offers, not just the player's two.
    bool include_all?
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
      input = {feud_id: $input.feud_id}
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
  
    // The pass that lasts until the feud ends, null when the game has none.
    var $feud_pass_offer_out {
      value = null
    }
  
    // The player's own live pass, if any. Unlike the catalogue above this is
    // private, so it stays at "not active" for an unauthenticated read rather
    // than leaking whether a given player id holds one.
    var $pass_state_out {
      value = {active: false, expires_at: null, seconds_remaining: 0}
    }
  
    // Any free top-up that has come due is paid out on read, rather than
    // waiting for the next six-hourly sweep: "2 free 72 hours after you pick
    // it" then holds to the minute for whoever is looking. The renewal only
    // ever credits what is due, so reading twice grants nothing extra.
    conditional {
      if ($authed && $boost_enabled) {
        try_catch {
          try {
            function.run "feud/boost_grant_renewal" {
              input = {
                feud_id       : $input.feud_id
                feud_player_id: $input.player_id
              }
            } as $_renewed
          }
        
          catch {
            // Non-fatal: the sweep will catch it up.
          }
        }
      }
    }
  
    // The player's two boosts. An unauthenticated read gets the defaults: picks
    // are the player's own business.
    var $resolve_player_id {
      value = 0
    }
  
    conditional {
      if ($authed) {
        var.update $resolve_player_id {
          value = $input.player_id
        }
      }
    }
  
    function.run "feud/boost_loadout_resolve" {
      input = {
        feud_id       : $input.feud_id
        feud_player_id: $resolve_player_id
      }
    } as $resolved
  
    var $loadout {
      value = $resolved.loadout
    }
  
    var $include_all {
      value = ($input.include_all|first_notnull:false) == true
    }
  
    // "A + B Combo", from the loadout's names in loadout order, without each
    // name's trailing "Boost" ("Need 4 Speed + Freeze Combo").
    var $loadout_names {
      value = []
    }
  
    foreach ($loadout) {
      each as $lk {
        foreach ($resolved.catalogue) {
          each as $row {
            conditional {
              if ($row.boost_key == $lk) {
                array.push $loadout_names {
                  value = "/ Boost$/"|regex_replace:"":$row.name
                }
              }
            }
          }
        }
      }
    }
  
    var $combo_name {
      value = ""
    }
  
    var $combo_description_list {
      value = ""
    }
  
    foreach ($loadout_names) {
      each as $n {
        conditional {
          if ($combo_name == "") {
            var.update $combo_name {
              value = $n
            }
          
            var.update $combo_description_list {
              value = $n
            }
          }
        
          else {
            var.update $combo_name {
              value = $combo_name ~ " + " ~ $n
            }
          
            var.update $combo_description_list {
              value = $combo_description_list ~ " and " ~ $n
            }
          }
        }
      }
    }
  
    conditional {
      if ($authed) {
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
      if ($boost_enabled) {
        // The timed pass stays `unlimited_pass`, as the panel has always read
        // it; the pass that lasts until the feud ends is `unlimited_pass_feud`.
        db.query boost_unlimited_pass {
          where = $db.boost_unlimited_pass.game_id == $feud.game_id && $db.boost_unlimited_pass.enabled == true && $db.boost_unlimited_pass.until_feud_end != true
          return = {type: "single"}
        } as $pass_offer
      
        conditional {
          if ($pass_offer != null) {
            var.update $pass_offer_out {
              value = {
                pass_id       : $pass_offer.id
                name          : $pass_offer.name
                description   : $pass_offer.description
                duration_hours: $pass_offer.duration_hours|first_notnull:6|to_int
                price_cents   : $pass_offer.price_cents|first_notnull:0|to_int
                currency      : ($pass_offer.currency|first_notnull:"usd")|to_text|to_lower
              }
            }
          }
        }
      
        db.query boost_unlimited_pass {
          where = $db.boost_unlimited_pass.game_id == $feud.game_id && $db.boost_unlimited_pass.enabled == true && $db.boost_unlimited_pass.until_feud_end == true
          return = {type: "single"}
        } as $feud_pass_offer
      
        conditional {
          if ($feud_pass_offer != null) {
            var.update $feud_pass_offer_out {
              value = {
                pass_id       : $feud_pass_offer.id
                name          : $feud_pass_offer.name
                description   : $feud_pass_offer.description
                until_feud_end: true
                price_cents   : $feud_pass_offer.price_cents|first_notnull:0|to_int
                currency      : ($feud_pass_offer.currency|first_notnull:"usd")|to_text|to_lower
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
            var $combo_size {
              value = $combo.bundle_size|first_notnull:0|to_int
            }
          
            var $combo_name_out {
              value = $combo.name
            }
          
            var $combo_description_out {
              value = $combo.description
            }
          
            conditional {
              if ($combo_name != "") {
                var.update $combo_name_out {
                  value = $combo_name ~ " Combo"
                }
              
                var.update $combo_description_out {
                  value = ($combo_size|to_text) ~ " of each: " ~ $combo_description_list ~ ", in one pack."
                }
              }
            }
          
            var.update $combo_out {
              value = {
                combo_id          : $combo.id
                name              : $combo_name_out
                description       : $combo_description_out
                bundle_size       : $combo_size
                bundle_price_cents: $combo.bundle_price_cents|first_notnull:0|to_int
                currency          : ($combo.currency|first_notnull:"usd")|to_text|to_lower
                boost_keys        : $loadout
              }
            }
          }
        }
      
        var $catalogue {
          value = $resolved.catalogue
        }
      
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
            var $in_loadout {
              value = false
            }
          
            foreach ($loadout) {
              each as $lk {
                conditional {
                  if ($lk == $boost.boost_key) {
                    var.update $in_loadout {
                      value = true
                    }
                  }
                }
              }
            }
          
            var $listed {
              value = $include_all || $in_loadout
            }
          
            var $row_balance {
              value = 0
            }
          
            // When a picked boost's first free 2 arrive: 72 hours after it was
            // first picked, until a free grant has been paid out for it.
            var $free_grant_at_ms {
              value = null
            }
          
            // When this boost's 72-hour clock last started, in ms, and why.
            var $last_clock_ms {
              value = 0
            }
          
            var $last_clock_reason {
              value = ""
            }
          
            conditional {
              if ($authed && $listed) {
                db.query feud_boost_ledger {
                  where = $db.feud_boost_ledger.feud_player_id == $input.player_id && $db.feud_boost_ledger.boost_key == $boost.boost_key && ($db.feud_boost_ledger.reason == "welcome_grant" || $db.feud_boost_ledger.reason == "free_renewal" || $db.feud_boost_ledger.reason == "loadout_pick")
                  sort = {feud_boost_ledger.created_at: "desc"}
                  return = {type: "single"}
                } as $last_clock
              
                conditional {
                  if ($last_clock != null) {
                    var.update $last_clock_ms {
                      value = $last_clock.created_at|to_ms
                    }
                  
                    var.update $last_clock_reason {
                      value = $last_clock.reason
                    }
                  
                    conditional {
                      if ($last_clock.reason == "loadout_pick") {
                        var.update $free_grant_at_ms {
                          value = ($last_clock.created_at|to_ms) + (72 * 3600 * 1000)
                        }
                      }
                    }
                  }
                }
              }
            }
          
            conditional {
              if ($authed && $listed) {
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
          
            // A renewal only refills a boost that has run out (see
            // feud/boost_grant_renewal), so the refill time is only reported
            // for an empty one, from whichever clock it runs on. A boost with
            // any left reports none, since nothing would arrive.
            conditional {
              if ($last_clock_ms > 0 && $row_balance < 1) {
                var.update $free_grant_at_ms {
                  value = $last_clock_ms + (72 * 3600 * 1000)
                }
              }
            
              else {
                var.update $free_grant_at_ms {
                  value = null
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
          
            var $row_free_default {
              value = false
            }
          
            conditional {
              if ($boost.free_default) {
                var.update $row_free_default {
                  value = true
                }
              }
            }
          
            // Price of one use from the prepaid balance; 0 = not sold per use.
            var $row_use_price_cents {
              value = $boost.use_price_cents|first_notnull:0|to_int
            }
          
            conditional {
              if ($listed) {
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
                    free_default       : $row_free_default
                    in_loadout         : $in_loadout
                    free_grant_at_ms   : $free_grant_at_ms
                    use_price_cents    : $row_use_price_cents
                    sort_order         : $boost.sort_order|first_notnull:0
                  }
                }
              }
            }
          }
        }
      }
    }
  
    // The prepaid balance (docs/boost_balance_spec.md): the player's own,
    // only for a valid session. status "needs_proof" means their email has a
    // balance they must confirm with balance_link before it shows here.
    var $money_out {
      value = null
    }
  
    conditional {
      if ($authed) {
        function.run "balance/player_account" {
          input = {feud_player_id: $input.player_id}
        } as $money_account
      
        var.update $money_out {
          value = {
            status      : $money_account.status
            paid_cents  : $money_account.paid_cents
            credit_cents: $money_account.credit_cents
            total_cents : $money_account.total_cents
            full_cents  : $money_account.full_cents
            frozen      : $money_account.frozen
          }
        }
      }
    }
  }

  response = {
    boost_enabled      : $boost_enabled
    money              : $money_out
    boosts_per_attempt : 2
    boosts_locked      : $boosts_locked
    session_valid      : $authed
    boosts             : $boosts
    combo              : $combo_out
    unlimited_pass     : $pass_offer_out
    unlimited_pass_feud: $feud_pass_offer_out
    unlimited          : $pass_state_out
    loadout            : $loadout
    loadout_size       : $resolved.size
    loadout_picked     : $resolved.picked
  }

  guid = "NxFzeFd89ZKvta2CyPCOoehsxjc"
}