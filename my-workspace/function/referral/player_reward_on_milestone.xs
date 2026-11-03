//   Called after a player joins a feud with someone's referral code. Every 10
//   players who join with a referrer's code earn that referrer a free
//   Unlimited Boost Pass on the same feud (at 10, 20, 30...), whether or not
//   any of them buys. Earned on top of the per-purchase reward
//   (referral/player_reward_on_purchase); a referred player who buys counts
//   toward both.
// 
//   Grants at most one milestone per call: each registration adds one referral,
//   so one is all that can become due. A milestone missed by an earlier failed
//   call is the lowest one still unrewarded, so the next call picks it up.
// 
//   The pass is a "comp" row, like the per-purchase reward, so revenue, sales
//   stats and payouts never count it as a sale. It stacks onto a pass the
//   referrer already has live.
function "referral/player_reward_on_milestone" {
  input {
    int feud_id
    int referrer_player_id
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
  
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    db.query boost_unlimited_pass {
      where = $db.boost_unlimited_pass.game_id == $feud.game_id
      return = {type: "single"}
    } as $pass_type
  
    var $reward_pass_id {
      value = 0
    }
  
    var $reward_expires_at {
      value = null
    }
  
    db.transaction {
      stack {
        // Re-checked inside the transaction: two registrations landing at
        // once must not both grant this milestone. The unique index on
        // (referrer_player_id, milestone) backs this up.
        db.query player_referral_milestone {
          where = $db.player_referral_milestone.referrer_player_id == $input.referrer_player_id && $db.player_referral_milestone.milestone == $milestone
          return = {type: "count"}
        } as $already
      
        conditional {
          if ($already < 1) {
            var $now_ts {
              value = "now"|to_timestamp
            }
          
            conditional {
              if ($pass_type != null) {
                function.run "payment/boost_pass_status" {
                  input = {
                    feud_id       : $input.feud_id
                    feud_player_id: $input.referrer_player_id
                  }
                } as $existing_pass
              
                var $window_from {
                  value = $now_ts
                }
              
                conditional {
                  if ($existing_pass.active) {
                    var.update $window_from {
                      value = $existing_pass.expires_at
                    }
                  }
                }
              
                var $hours {
                  value = $pass_type.duration_hours|first_notnull:24|to_int
                }
              
                conditional {
                  if ($hours < 1) {
                    var.update $hours {
                      value = 24
                    }
                  }
                }
              
                var $window_secs {
                  value = $hours * 3600
                }
              
                var.update $reward_expires_at {
                  value = $window_from
                    |add_secs_to_timestamp:$window_secs
                }
              
                db.add feud_boost_unlimited_purchase {
                  data = {
                    feud_id                   : $input.feud_id
                    feud_player_id            : $input.referrer_player_id
                    pass_id                   : $pass_type.id
                    duration_hours            : $hours
                    total_amount_cents        : 1
                    currency                  : ($pass_type.currency|first_notnull:"usd")|to_lower
                    status                    : "paid"
                    provider                  : "comp"
                    provider_session_id       : "referral_milestone_feud" ~ $input.feud_id ~ "_player" ~ $input.referrer_player_id ~ "_m" ~ $milestone
                    provider_payment_intent_id: ""
                    paid_at                   : $now_ts
                    starts_at                 : $now_ts
                    expires_at                : $reward_expires_at
                    credited_at               : $now_ts
                  }
                } as $reward_row
              
                var.update $reward_pass_id {
                  value = $reward_row.id
                }
              }
            }
          
            db.add player_referral_milestone {
              data = {
                feud_id                : $input.feud_id
                referrer_player_id     : $input.referrer_player_id
                milestone              : $milestone
                reward_pass_purchase_id: $reward_pass_id
              }
            } as $_milestone_row
          }
        }
      }
    }
  }

  response = {
    rewarded               : $reward_pass_id > 0
    milestone              : $milestone
    reward_pass_purchase_id: $reward_pass_id
    expires_at             : $reward_expires_at
  }

  guid = "xj6aNHhtT3p2Y9D8mGXu-xV_UxM"
}