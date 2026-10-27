//  Called after any Boost purchase settles (pack, combo or Unlimited Pass). If
//  the buyer joined with a referral code and their referrer hasn't been
//  rewarded yet, this is the buyer's first purchase: give the referrer a free
//  Unlimited Boost Pass on the same feud. Does nothing otherwise, so it is safe
//  to call on every settlement.
// 
//  The pass is a "comp" row, the same shape as passes the Feud team grants by
//  hand, so revenue, sales stats and payouts never count it as a sale. It
//  stacks onto a pass the referrer already has live, like a bought one.
function "referral/player_reward_on_purchase" {
  input {
    int feud_player_id
    text purchase_kind filters=trim
    int purchase_id
  }

  stack {
    db.query player_referral {
      where = $db.player_referral.referred_player_id == $input.feud_player_id && $db.player_referral.status == "pending"
      return = {type: "single"}
    } as $referral
  
    conditional {
      if ($referral == null) {
        return {
          value = {rewarded: false, reason: "no pending referral"}
        }
      }
    }
  
    db.get feud {
      field_name = "id"
      field_value = $referral.feud_id
    } as $feud
  
    db.query boost_unlimited_pass {
      where = $db.boost_unlimited_pass.game_id == $feud.game_id
      return = {type: "single"}
    } as $pass_type
  
    conditional {
      if ($pass_type == null) {
        db.edit player_referral {
          field_name = "id"
          field_value = $referral.id
          data = {
            status               : "no_pass"
            trigger_purchase_kind: $input.purchase_kind
            trigger_purchase_id  : $input.purchase_id
          }
        } as $_no_pass
      
        return {
          value = {rewarded: false, reason: "game has no unlimited pass"}
        }
      }
    }
  
    var $reward_pass_id {
      value = 0
    }
  
    var $reward_expires_at {
      value = null
    }
  
    db.transaction {
      stack {
        // Re-read inside the transaction: two purchases settling at once must
        // not both grant a pass.
        db.get player_referral {
          field_name = "id"
          field_value = $referral.id
        } as $fresh
      
        conditional {
          if ($fresh.status == "pending") {
            function.run "payment/boost_pass_status" {
              input = {
                feud_id       : $referral.feud_id
                feud_player_id: $referral.referrer_player_id
              }
            } as $existing_pass
          
            var $now_ts {
              value = "now"|to_timestamp
            }
          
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
                feud_id                   : $referral.feud_id
                feud_player_id            : $referral.referrer_player_id
                pass_id                   : $pass_type.id
                duration_hours            : $hours
                total_amount_cents        : 1
                currency                  : ($pass_type.currency|first_notnull:"usd")|to_lower
                status                    : "paid"
                provider                  : "comp"
                provider_session_id       : "referral_feud" ~ $referral.feud_id ~ "_player" ~ $referral.referrer_player_id ~ "_ref" ~ $referral.id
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
          
            db.edit player_referral {
              field_name = "id"
              field_value = $referral.id
              data = {
                status                 : "rewarded"
                rewarded_at            : $now_ts
                trigger_purchase_kind  : $input.purchase_kind
                trigger_purchase_id    : $input.purchase_id
                reward_pass_purchase_id: $reward_row.id
              }
            } as $_rewarded
          }
        }
      }
    }
  }

  response = {
    rewarded               : $reward_pass_id > 0
    reward_pass_purchase_id: $reward_pass_id
    expires_at             : $reward_expires_at
  }

  guid = "hHlJ-fkqr-8G5k4Av9TXRGYc470"
}