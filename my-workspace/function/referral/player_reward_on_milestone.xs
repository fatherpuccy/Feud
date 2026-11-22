//    Called after a player joins a feud with someone's referral code. Every 10
//    players who join with a referrer's code earn that referrer 5 Boosts of
//    every kind the game offers on the same feud (at 10, 20, 30...), whether or
//    not any of them buys. Earned on top of the per-purchase reward
//    (referral/player_reward_on_purchase, a free Unlimited Boost Pass); a
//    referred player who buys counts toward both.
// 
//    Grants at most one milestone per call: each registration adds one referral,
//    so one is all that can become due. A milestone missed by an earlier failed
//    call is the lowest one still unrewarded, so the next call picks it up.
// 
//    The boosts are credited like any other, with ledger reason
//    "referral_reward". That is not a free-grant clock, so the 72-hour refill
//    is unaffected, and as with bought boosts the refill leaves them alone
//    until the player has used them all.
function "referral/player_reward_on_milestone" {
  input {
    int feud_id
    int referrer_player_id
  
    // Boosts of each kind per milestone.
    int boosts_each?=5
  }

  stack {
    var $every {
      value = 10
    }
  
    db.query player_referral {
      where = $db.player_referral.referrer_player_id == $input.referrer_player_id
      return = {type: "count"}
    } as $referred_count
  
    var $reached {
      value = ($referred_count / $every)|floor
    }
  
    db.query player_referral_milestone {
      where = $db.player_referral_milestone.referrer_player_id == $input.referrer_player_id
      return = {type: "count"}
    } as $handled
  
    conditional {
      if ($reached <= $handled) {
        return {
          value = {
            rewarded      : false
            reason        : "no milestone due"
            referred_count: $referred_count
          }
        }
      }
    }
  
    // The lowest milestone not yet handled.
    var $milestone {
      value = ($handled + 1) * $every
    }
  
    var $each {
      value = $input.boosts_each|first_notnull:5
    }
  
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    db.query boost_type {
      where = $db.boost_type.game_id == $feud.game_id && $db.boost_type.enabled == true
      sort = {boost_type.sort_order: "asc"}
      return = {type: "list"}
    } as $catalogue
  
    var $granted {
      value = []
    }

    // Prepaid balance model (docs/boost_balance_spec.md 3.8): once the
    // BOOST_BALANCE_LIVE environment variable is "1", a milestone pays $5 of
    // free balance credit instead of boosts. The referrer's account is found
    // or created before the transaction, so a creation race can't abort it.
    var $mode_raw {
      value = ($env.BOOST_BALANCE_LIVE|first_notnull:"")|to_text|trim
    }

    var $balance_mode {
      value = $mode_raw == "1"
    }

    var $credit_account_id {
      value = 0
    }

    var $boosts_each_recorded {
      value = $each
    }

    var $credited_cents {
      value = 0
    }

    conditional {
      if ($balance_mode) {
        var.update $boosts_each_recorded {
          value = 0
        }

        function.run "balance/player_account" {
          input = {feud_player_id: $input.referrer_player_id}
        } as $referrer_balance

        precondition ($referrer_balance.status != "no_email") {
          error_type = "inputerror"
          error = "Referrer has no email for a Boost balance"
        }

        var.update $credit_account_id {
          value = $referrer_balance.account_id
        }

        conditional {
          if ($credit_account_id == 0) {
            function.run "balance/ensure_account" {
              input = {
                email_canonical: $referrer_balance.email_canonical
                feud_player_id : $input.referrer_player_id
                linked_via     : "referral"
              }
            } as $ensured

            var.update $credit_account_id {
              value = $ensured.account_id
            }
          }
        }
      }
    }

    db.transaction {
      stack {
        // Claimed before anything is credited. The unique index on
        // (referrer_player_id, milestone) makes a second claim of the same
        // milestone fail and roll this back, so two registrations landing at
        // once can't both pay it.
        db.add player_referral_milestone {
          data = {
            feud_id                : $input.feud_id
            referrer_player_id     : $input.referrer_player_id
            milestone              : $milestone
            reward_pass_purchase_id: 0
            reward_boosts_each     : $boosts_each_recorded
          }
        } as $_milestone_row

        conditional {
          if ($balance_mode) {
            var $milestone_note {
              value = "Referral milestone: " ~ ($milestone|to_text) ~ " players joined with this code"
            }

            function.run "balance/apply" {
              input = {
                account_id    : $credit_account_id
                idem_key      : "milestone:" ~ ($_milestone_row.id|to_text)
                kind          : "milestone_credit"
                credit_delta  : 500
                feud_id       : $input.feud_id
                feud_player_id: $input.referrer_player_id
                note          : $milestone_note
                allow_frozen  : true
              }
            } as $_milestone_credit

            var.update $credited_cents {
              value = 500
            }
          }

          else {
            foreach ($catalogue) {
              each as $boost {
                function.run "payment/boost_credit" {
                  input = {
                    feud_id       : $input.feud_id
                    feud_player_id: $input.referrer_player_id
                    boost_key     : $boost.boost_key
                    quantity      : $each
                    reason        : "referral_reward"
                    note          : "Referral milestone: " ~ $milestone ~ " players joined with this code"
                  }
                } as $credited

                array.push $granted {
                  value = {boost_key: $boost.boost_key, balance: $credited.balance}
                }
              }
            }
          }
        }
      }
    }

    var $rewarded {
      value = ($granted|count) > 0 || $credited_cents > 0
    }
  }

  response = {
    rewarded    : $rewarded
    milestone   : $milestone
    boosts_each : $boosts_each_recorded
    credit_cents: $credited_cents
    granted     : $granted
  }

  guid = "xj6aNHhtT3p2Y9D8mGXu-xV_UxM"
}