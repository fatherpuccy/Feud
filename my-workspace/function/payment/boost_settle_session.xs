//  Settle a Boost checkout session: verify with Stripe, then credit once.
// 
//  Safe to call any number of times, from anywhere, by anyone who knows a
//  session id. All three of these must hold before a single boost is credited:
//    1. we have a pending purchase row we created ourselves for that session id
//    2. Stripe itself reports the session as paid
//    3. the amount and currency Stripe collected match what we recorded
//  credited_at is the idempotency latch, so the webhook and the browser
//  returning from Checkout can both call this and only one credit lands.
// 
//  A session can be any of the three things Boosts are sold as, and this looks
//  for them in that order: a single boost pack (feud_boost_purchase), a combo
//  pack (feud_boost_combo_purchase), or an Unlimited Boost Pass
//  (feud_boost_unlimited_purchase). The first two credit wallets; the third
//  credits nothing and opens a time window instead.
function "payment/boost_settle_session" {
  input {
    text session_id filters=trim|min:1
  }

  stack {
    db.query feud_boost_purchase {
      where = $db.feud_boost_purchase.provider_session_id == $input.session_id
      return = {type: "single"}
    } as $purchase
  
    // A session with no row in the single-boost purchase table may instead be
    // a Combo purchase (see feud_boost_combo_purchase / tables/46_boost_combo.xs).
    // Settle that path here and return; if there's no combo row either, fall
    // through to the "unknown session" error below exactly as before.
    conditional {
      if ($purchase == null) {
        db.query feud_boost_combo_purchase {
          where = $db.feud_boost_combo_purchase.provider_session_id == $input.session_id
          return = {type: "single"}
        } as $combo_purchase
      
        conditional {
          if ($combo_purchase != null) {
            //  Already settled — return the same shape without crediting again.
            // 
            //  Tested as > 0, not != null, for the same reason as the
            //  single-boost path below: an uncredited row stores credited_at
            //  as 0, and 0 != null is true.
            conditional {
              if ($combo_purchase.credited_at > 0) {
                return {
                  value = {
                    settled           : true
                    already_settled   : true
                    purchase_id       : $combo_purchase.id
                    combo_id          : $combo_purchase.combo_id
                    quantity_per_boost: $combo_purchase.quantity_per_boost
                  }
                }
              }
            }
          
            function.run "payment/stripe_get_checkout_session" {
              input = {session_id: $input.session_id}
            } as $combo_session
          
            var $combo_paid {
              value = $combo_session.payment_status == "paid"
            }
          
            conditional {
              if ($combo_paid != true) {
                db.edit feud_boost_combo_purchase {
                  field_name = "id"
                  field_value = $combo_purchase.id
                  data = {status: "pending"}
                } as $_combo_untouched
              
                return {
                  value = {
                    settled        : false
                    already_settled: false
                    purchase_id    : $combo_purchase.id
                    reason         : "payment_not_completed"
                  }
                }
              }
            }
          
            // Stripe must have collected exactly what we priced. Guards
            // against a session that was created or modified outside our
            // checkout endpoint.
            precondition ($combo_session.amount_total == $combo_purchase.total_amount_cents) {
              error_type = "inputerror"
              error = "Amount mismatch on checkout session"
            }
          
            precondition (($combo_session.currency|to_text|to_lower) == ($combo_purchase.currency|to_text|to_lower)) {
              error_type = "inputerror"
              error = "Currency mismatch on checkout session"
            }
          
            db.edit feud_boost_combo_purchase {
              field_name = "id"
              field_value = $combo_purchase.id
              data = {
                status                    : "paid"
                paid_at                   : "now"|to_timestamp
                credited_at               : "now"|to_timestamp
                provider_payment_intent_id: $combo_session.payment_intent|to_text
              }
            } as $settled_combo_purchase
          
            db.get boost_combo {
              field_name = "id"
              field_value = $settled_combo_purchase.combo_id
            } as $combo
          
            // A combo credits the two boosts the player had picked when they
            // bought it, recorded on the purchase at checkout. A purchase made
            // before picks existed has none recorded and credits every enabled
            // boost of the game, as combos used to.
            var $combo_credited {
              value = []
            }
          
            var $combo_keys {
              value = []
            }
          
            conditional {
              if ($settled_combo_purchase.boost_keys != null) {
                foreach ($settled_combo_purchase.boost_keys) {
                  each as $recorded_key {
                    array.push $combo_keys {
                      value = $recorded_key
                    }
                  }
                }
              }
            }
          
            conditional {
              if ($combo != null && ($combo_keys|count) == 0) {
                db.query boost_type {
                  where = $db.boost_type.game_id == $combo.game_id && $db.boost_type.enabled == true
                  sort = {boost_type.sort_order: "asc"}
                  return = {type: "list"}
                } as $combo_catalogue
              
                foreach ($combo_catalogue) {
                  each as $combo_boost {
                    array.push $combo_keys {
                      value = $combo_boost.boost_key
                    }
                  }
                }
              }
            }
          
            foreach ($combo_keys) {
              each as $combo_key {
                function.run "payment/boost_credit" {
                  input = {
                    feud_id       : $settled_combo_purchase.feud_id
                    feud_player_id: $settled_combo_purchase.feud_player_id
                    boost_key     : $combo_key
                    quantity      : $settled_combo_purchase.quantity_per_boost
                    reason        : "purchase"
                    note          : "stripe combo:" ~ $input.session_id
                  }
                } as $combo_credit_result
              
                array.push $combo_credited {
                  value = {
                    boost_key: $combo_key
                    balance  : $combo_credit_result.balance
                  }
                }
              }
            }
          
            // Referral reward: the buyer's first purchase gives their referrer a free
            // Unlimited Pass. Never allowed to fail the purchase itself.
            try_catch {
              try {
                function.run "referral/player_reward_on_purchase" {
                  input = {
                    feud_player_id: $settled_combo_purchase.feud_player_id
                    purchase_kind : "combo"
                    purchase_id   : $settled_combo_purchase.id
                  }
                } as $_referral_reward
              }
            
              catch {
                // Non-fatal: the purchase is already settled and credited.
              }
            }
          
            return {
              value = {
                settled           : true
                already_settled   : false
                purchase_id       : $settled_combo_purchase.id
                combo_id          : $settled_combo_purchase.combo_id
                quantity_per_boost: $settled_combo_purchase.quantity_per_boost
                credited          : $combo_credited
              }
            }
          }
        }
      
        // Third and last shape a session can have: an Unlimited Boost Pass
        // (see feud_boost_unlimited_purchase / tables/48_boost_unlimited_pass.xs).
        // Settling one credits no wallet at all — it opens a time window,
        // after which the activate endpoint stops asking the wallet whether
        // the player can afford a boost.
        conditional {
          if ($combo_purchase == null) {
            db.query feud_boost_unlimited_purchase {
              where = $db.feud_boost_unlimited_purchase.provider_session_id == $input.session_id
              return = {type: "single"}
            } as $pass_purchase
          
            conditional {
              if ($pass_purchase != null) {
                // Already settled — return the same shape without opening a
                // second window. Tested as > 0 for the same reason as the
                // other two paths: an unsettled row stores credited_at as 0,
                // and 0 != null is true.
                conditional {
                  if ($pass_purchase.credited_at > 0) {
                    return {
                      value = {
                        settled        : true
                        already_settled: true
                        purchase_id    : $pass_purchase.id
                        pass_id        : $pass_purchase.pass_id
                        duration_hours : $pass_purchase.duration_hours
                        expires_at     : $pass_purchase.expires_at
                      }
                    }
                  }
                }
              
                function.run "payment/stripe_get_checkout_session" {
                  input = {session_id: $input.session_id}
                } as $pass_session
              
                var $pass_paid {
                  value = $pass_session.payment_status == "paid"
                }
              
                conditional {
                  if ($pass_paid != true) {
                    db.edit feud_boost_unlimited_purchase {
                      field_name = "id"
                      field_value = $pass_purchase.id
                      data = {status: "pending"}
                    } as $_pass_untouched
                  
                    return {
                      value = {
                        settled        : false
                        already_settled: false
                        purchase_id    : $pass_purchase.id
                        reason         : "payment_not_completed"
                      }
                    }
                  }
                }
              
                // Stripe must have collected exactly what we priced. Guards
                // against a session that was created or modified outside our
                // checkout endpoint.
                precondition ($pass_session.amount_total == $pass_purchase.total_amount_cents) {
                  error_type = "inputerror"
                  error = "Amount mismatch on checkout session"
                }
              
                precondition (($pass_session.currency|to_text|to_lower) == ($pass_purchase.currency|to_text|to_lower)) {
                  error_type = "inputerror"
                  error = "Currency mismatch on checkout session"
                }
              
                //  Buying a second pass while one is still live stacks rather
                //  than restarts: the new window is measured from the existing
                //  expiry, so no paid-for hours are thrown away.
                // 
                //  Read before the row below is flipped to "paid", since
                //  boost_pass_status only counts paid rows and would otherwise
                //  find the pass being settled right now and stack it on
                //  itself.
                function.run "payment/boost_pass_status" {
                  input = {
                    feud_id       : $pass_purchase.feud_id
                    feud_player_id: $pass_purchase.feud_player_id
                  }
                } as $existing_pass
              
                var $pass_starts_at {
                  value = "now"|to_timestamp
                }
              
                var $pass_window_from {
                  value = $pass_starts_at
                }
              
                conditional {
                  if ($existing_pass.active) {
                    var.update $pass_window_from {
                      value = $existing_pass.expires_at
                    }
                  }
                }
              
                var $pass_hours {
                  value = $pass_purchase.duration_hours|first_notnull:0|to_int
                }
              
                conditional {
                  if ($pass_hours < 1) {
                    var.update $pass_hours {
                      value = 6
                    }
                  }
                }
              
                var $pass_window_secs {
                  value = $pass_hours * 3600
                }
              
                var $pass_expires_at {
                  value = $pass_window_from
                    |add_secs_to_timestamp:$pass_window_secs
                }

                // A whole-feud pass (boost_unlimited_pass.until_feud_end) runs
                // until the feud ends instead, whatever a live pass had left.
                // Null checks are nested: reading a field of a null record
                // throws even behind `!= null &&`.
                db.get boost_unlimited_pass {
                  field_name = "id"
                  field_value = $pass_purchase.pass_id
                } as $bought_pass

                conditional {
                  if ($bought_pass != null) {
                    conditional {
                      if ($bought_pass.until_feud_end == true) {
                        db.get feud {
                          field_name = "id"
                          field_value = $pass_purchase.feud_id
                        } as $pass_feud

                        conditional {
                          if ($pass_feud != null) {
                            conditional {
                              if ($pass_feud.end_time != null) {
                                var.update $pass_expires_at {
                                  value = $pass_feud.end_time
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              
                db.edit feud_boost_unlimited_purchase {
                  field_name = "id"
                  field_value = $pass_purchase.id
                  data = {
                    status                    : "paid"
                    paid_at                   : "now"|to_timestamp
                    credited_at               : "now"|to_timestamp
                    starts_at                 : $pass_starts_at
                    expires_at                : $pass_expires_at
                    provider_payment_intent_id: $pass_session.payment_intent|to_text
                  }
                } as $settled_pass_purchase
              
                // Referral reward: the buyer's first purchase gives their referrer a free
                // Unlimited Pass. Never allowed to fail the purchase itself.
                try_catch {
                  try {
                    function.run "referral/player_reward_on_purchase" {
                      input = {
                        feud_player_id: $settled_pass_purchase.feud_player_id
                        purchase_kind : "pass"
                        purchase_id   : $settled_pass_purchase.id
                      }
                    } as $_referral_reward
                  }
                
                  catch {
                    // Non-fatal: the purchase is already settled and credited.
                  }
                }
              
                return {
                  value = {
                    settled        : true
                    already_settled: false
                    purchase_id    : $settled_pass_purchase.id
                    pass_id        : $settled_pass_purchase.pass_id
                    duration_hours : $pass_hours
                    expires_at     : $pass_expires_at
                    stacked        : $existing_pass.active
                  }
                }
              }
            }
          }
        }
      }
    }
  
    precondition ($purchase != null) {
      error_type = "notfound"
      error = "Unknown checkout session"
    }
  
    //  Already settled — return the same shape without crediting again.
    // 
    //  Tested as > 0, not != null: an uncredited row stores credited_at as 0,
    //  and 0 != null is true, which would make every fresh purchase look
    //  already-settled and silently skip the credit.
    conditional {
      if ($purchase.credited_at > 0) {
        return {
          value = {
            settled        : true
            already_settled: true
            purchase_id    : $purchase.id
            boost_key      : $purchase.boost_key
            quantity       : $purchase.quantity
          }
        }
      }
    }
  
    function.run "payment/stripe_get_checkout_session" {
      input = {session_id: $input.session_id}
    } as $session
  
    var $paid {
      value = $session.payment_status == "paid"
    }
  
    conditional {
      if ($paid != true) {
        db.edit feud_boost_purchase {
          field_name = "id"
          field_value = $purchase.id
          data = {status: "pending"}
        } as $_untouched
      
        return {
          value = {
            settled        : false
            already_settled: false
            purchase_id    : $purchase.id
            reason         : "payment_not_completed"
          }
        }
      }
    }
  
    // Stripe must have collected exactly what we priced. Guards against a
    // session that was created or modified outside our checkout endpoint.
    precondition ($session.amount_total == $purchase.total_amount_cents) {
      error_type = "inputerror"
      error = "Amount mismatch on checkout session"
    }
  
    precondition (($session.currency|to_text|to_lower) == ($purchase.currency|to_text|to_lower)) {
      error_type = "inputerror"
      error = "Currency mismatch on checkout session"
    }
  
    db.edit feud_boost_purchase {
      field_name = "id"
      field_value = $purchase.id
      data = {
        status                    : "paid"
        paid_at                   : "now"|to_timestamp
        credited_at               : "now"|to_timestamp
        provider_payment_intent_id: $session.payment_intent|to_text
      }
    } as $settled_purchase
  
    function.run "payment/boost_credit" {
      input = {
        feud_id       : $purchase.feud_id
        feud_player_id: $purchase.feud_player_id
        boost_key     : $purchase.boost_key
        quantity      : $purchase.quantity
        purchase_id   : $purchase.id
        reason        : "purchase"
        note          : "stripe:" ~ $input.session_id
      }
    } as $credit
  
    // Referral reward: the buyer's first purchase gives their referrer a free
    // Unlimited Pass. Never allowed to fail the purchase itself.
    try_catch {
      try {
        function.run "referral/player_reward_on_purchase" {
          input = {
            feud_player_id: $purchase.feud_player_id
            purchase_kind : "boost"
            purchase_id   : $purchase.id
          }
        } as $_referral_reward
      }
    
      catch {
        // Non-fatal: the purchase is already settled and credited.
      }
    }
  }

  response = {
    settled        : true
    already_settled: false
    purchase_id    : $settled_purchase.id
    boost_key      : $settled_purchase.boost_key
    quantity       : $settled_purchase.quantity
    balance        : $credit.boosts_available
  }

  guid = "UKBV_mEjDf9Pq0Kq91NLCF7Uv74"
}