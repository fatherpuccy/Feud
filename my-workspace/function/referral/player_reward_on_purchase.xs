//   Called after any Boost purchase settles (pack, combo or Unlimited Pass). If
//   the buyer joined with a referral code and their referrer hasn't been
//   rewarded yet, this is the buyer's first purchase: the referrer gets the
//   same thing for free, on the same feud. Does nothing otherwise, so it is
//   safe to call on every settlement.
// 
//   - pass:  a free 24-hour Unlimited Boost Pass, as a "comp" row (the
//            same shape as passes the Feud team grants by hand), so
//            revenue, sales stats and payouts never count it as a sale.
//            Always the timed pass, even when the buyer bought the
//            whole-feud one: a whole-feud pass can only be had by buying it.
//            It stacks onto a pass the referrer already has live.
//   - combo: the same boosts the buyer got, in the same quantity (the
//            purchase row records both), even if they aren't in the
//            referrer's own two picks.
//   - boost: a single pack (no longer sold, but older checkouts can still
//            settle): the same boost and quantity.
// 
//   Mirrored boosts use ledger reason "referral_reward", which is not a
//   free-refill clock, so the 72-hour refill leaves them alone.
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
  
    // The boosts to mirror for a combo or a pack: [{boost_key, quantity}].
    var $mirror_boosts {
      value = []
    }
  
    conditional {
      if ($input.purchase_kind == "combo") {
        db.get feud_boost_combo_purchase {
          field_name = "id"
          field_value = $input.purchase_id
        } as $combo_row
      
        conditional {
          if ($combo_row != null) {
            var $combo_keys {
              value = $combo_row.boost_keys ?? []
            }
          
            foreach ($combo_keys) {
              each as $combo_key {
                array.push $mirror_boosts {
                  value = {
                    boost_key: $combo_key
                    quantity : $combo_row.quantity_per_boost
                  }
                }
              }
            }
          }
        }
      }
    
      elseif ($input.purchase_kind == "boost") {
        db.get feud_boost_purchase {
          field_name = "id"
          field_value = $input.purchase_id
        } as $pack_row
      
        conditional {
          if ($pack_row != null) {
            array.push $mirror_boosts {
              value = {
                boost_key: $pack_row.boost_key
                quantity : $pack_row.quantity
              }
            }
          }
        }
      }
    }
  
    // For a pass: always the game's 24-hour timed pass. A whole-feud pass
    // can only be had by buying it, so a referred player buying one still
    // earns their referrer the 24-hour pass.
    var $pass_type {
      value = null
    }
  
    conditional {
      if ($input.purchase_kind == "pass") {
        db.query boost_unlimited_pass {
          where = $db.boost_unlimited_pass.game_id == $feud.game_id && $db.boost_unlimited_pass.until_feud_end != true
          return = {type: "single"}
        } as $timed_pass
      
        var.update $pass_type {
          value = $timed_pass
        }
      }
    }
  
    var $reward_pass_id {
      value = 0
    }
  
    var $reward_expires_at {
      value = null
    }
  
    var $granted {
      value = []
    }
  
    db.transaction {
      stack {
        // Re-read inside the transaction: two purchases settling at once must
        // not both reward the referrer.
        db.get player_referral {
          field_name = "id"
          field_value = $referral.id
        } as $fresh
      
        conditional {
          if ($fresh.status == "pending") {
            var $now_ts {
              value = "now"|to_timestamp
            }
          
            conditional {
              if ($input.purchase_kind == "pass" && $pass_type != null) {
                function.run "payment/boost_pass_status" {
                  input = {
                    feud_id       : $referral.feud_id
                    feud_player_id: $referral.referrer_player_id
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
              }
            
              else {
                foreach ($mirror_boosts) {
                  each as $mirror {
                    function.run "payment/boost_credit" {
                      input = {
                        feud_id       : $referral.feud_id
                        feud_player_id: $referral.referrer_player_id
                        boost_key     : $mirror.boost_key
                        quantity      : $mirror.quantity
                        reason        : "referral_reward"
                        note          : "Referral reward: same as the referred player's first purchase (" ~ $input.purchase_kind ~ " #" ~ $input.purchase_id ~ ")"
                      }
                    } as $credited
                  
                    array.push $granted {
                      value = {
                        boost_key: $mirror.boost_key
                        quantity : $mirror.quantity
                        balance  : $credited.balance
                      }
                    }
                  }
                }
              }
            }
          
            // "no_pass" when there was nothing to give (a pass on a game that
            // sells none, or a purchase row that couldn't be found); either
            // way the referral is settled and never rewarded twice.
            var $status {
              value = "no_pass"
            }
          
            // Counted on its own: a filter chain inside an || can evaluate
            // false in XanoScript.
            var $granted_count {
              value = $granted|count
            }
          
            conditional {
              if ($reward_pass_id > 0 || $granted_count > 0) {
                var.update $status {
                  value = "rewarded"
                }
              }
            }
          
            db.edit player_referral {
              field_name = "id"
              field_value = $referral.id
              data = {
                status                 : $status
                rewarded_at            : $now_ts
                trigger_purchase_kind  : $input.purchase_kind
                trigger_purchase_id    : $input.purchase_id
                reward_pass_purchase_id: $reward_pass_id
              }
            } as $_settled
          }
        }
      }
    }
  
    var $granted_total {
      value = $granted|count
    }
  }

  response = {
    rewarded               : $reward_pass_id > 0 || $granted_total > 0
    purchase_kind          : $input.purchase_kind
    reward_pass_purchase_id: $reward_pass_id
    expires_at             : $reward_expires_at
    granted                : $granted
  }

  guid = "hHlJ-fkqr-8G5k4Av9TXRGYc470"
}