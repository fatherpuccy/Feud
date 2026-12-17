//  Settle a top-up Checkout Session: verify with Stripe, then credit once.
// 
//  Called by both the Stripe webhook and the browser returning from Checkout,
//  possibly at the same moment. The credit is a balance/apply with idem_key
//  "topup:<id>", so it lands exactly once whatever the timing; the loser of a
//  race finds the top-up already credited and reports it as settled.
// 
//  After crediting (both non-fatal): the charge id and card fingerprint are
//  stored, the first-top-up referral reward runs, then the feud host's
//  earnings are recorded (balance/record_topup_earnings).
function "balance/settle_topup" {
  input {
    text session_id filters=trim|min:1
  }

  stack {
    db.query boost_balance_topup {
      where = $db.boost_balance_topup.provider_session_id == $input.session_id
      return = {type: "single"}
    } as $topup
  
    conditional {
      if ($topup == null) {
        return {
          value = {found: false, settled: false}
        }
      }
    }
  
    conditional {
      if ($topup.credited_at > 0) {
        return {
          value = {
            found          : true
            settled        : true
            already_settled: true
            topup_id       : $topup.id
            amount_cents   : $topup.amount_cents
          }
        }
      }
    }
  
    function.run "payment/stripe_get_checkout_session" {
      input = {session_id: $input.session_id}
    } as $session
  
    conditional {
      if ($session.payment_status != "paid") {
        return {
          value = {
            found   : true
            settled : false
            topup_id: $topup.id
            reason  : "payment_not_completed"
          }
        }
      }
    }
  
    // Stripe must have collected exactly what we priced.
    precondition ($session.amount_total == $topup.amount_cents) {
      error_type = "inputerror"
      error = "Amount mismatch on checkout session"
    }
  
    precondition (($session.currency|to_text|to_lower) == ($topup.currency|first_notnull:"usd"|to_text|to_lower)) {
      error_type = "inputerror"
      error = "Currency mismatch on checkout session"
    }
  
    var $payment_intent_id {
      value = ($session.payment_intent|first_notnull:"")|to_text
    }
  
    var $credited {
      value = false
    }
  
    var $settle_error {
      value = ""
    }
  
    try_catch {
      try {
        db.transaction {
          stack {
            function.run "balance/apply" {
              input = {
                account_id    : $topup.account_id
                idem_key      : "topup:" ~ ($topup.id|to_text)
                kind          : "topup"
                paid_delta    : $topup.amount_cents
                feud_id       : $topup.feud_id
                feud_player_id: $topup.feud_player_id
                topup_id      : $topup.id
                allow_frozen  : true
              }
            } as $applied
          
            conditional {
              if ($applied.applied) {
                db.edit boost_balance_topup {
                  field_name = "id"
                  field_value = $topup.id
                  data = {
                    status                    : "paid"
                    paid_at                   : "now"|to_timestamp
                    credited_at               : "now"|to_timestamp
                    remaining_cents           : $topup.amount_cents
                    provider_payment_intent_id: $payment_intent_id
                  }
                } as $_paid_topup
              
                var.update $credited {
                  value = true
                }
              }
            }
          }
        }
      }
    
      catch {
        var.update $settle_error {
          value = $error.message
        }
      }
    }
  
    db.get boost_balance_topup {
      field_name = "id"
      field_value = $topup.id
    } as $topup_now
  
    // Neither we nor a concurrent call credited it: a real failure, so the
    // caller (and Stripe, for the webhook) should try again.
    precondition ($credited || $topup_now.credited_at > 0) {
      error_type = "inputerror"
      error = "Top-up could not be credited: " ~ $settle_error
    }
  
    conditional {
      if ($credited) {
        try_catch {
          try {
            conditional {
              if ($payment_intent_id != "") {
                api.request {
                  url = "https://api.stripe.com/v1/payment_intents/" ~ $payment_intent_id ~ "?expand[]=latest_charge"
                  method = "GET"
                  headers = []
                    |push:"Authorization: Bearer " ~ $env.PAYMENT_PROVIDER_API_KEY
                    |push:"Accept: application/json"
                } as $intent_response
              
                var $intent {
                  value = $intent_response.response.result
                }
              
                var $charge_id {
                  value = ""
                }
              
                var $fingerprint {
                  value = ""
                }
              
                conditional {
                  if ($intent != null) {
                    var $charge {
                      value = $intent.latest_charge
                    }
                  
                    conditional {
                      if ($charge != null) {
                        var.update $charge_id {
                          value = ($charge.id|first_notnull:"")|to_text
                        }
                      
                        var $pm_details {
                          value = $charge.payment_method_details
                        }
                      
                        conditional {
                          if ($pm_details != null) {
                            var $card {
                              value = $pm_details.card
                            }
                          
                            conditional {
                              if ($card != null) {
                                var.update $fingerprint {
                                  value = ($card.fingerprint|first_notnull:"")|to_text
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              
                db.edit boost_balance_topup {
                  field_name = "id"
                  field_value = $topup.id
                  data = {charge_id: $charge_id, card_fingerprint: $fingerprint}
                } as $_charge_saved
              }
            }
          }
        
          catch {
            var $_charge_error {
              value = $error.message
            }
          }
        }
      
        try_catch {
          try {
            function.run "balance/referral_reward_on_topup" {
              input = {topup_id: $topup.id}
            } as $_referral
          }
        
          catch {
            var $_referral_error {
              value = $error.message
            }
          }
        }

        // The feud's host earns their share now, so it shows in their
        // analytics right away. The hourly job retries if this fails.
        try_catch {
          try {
            function.run "balance/record_topup_earnings" {
              input = {topup_id: $topup.id}
            } as $_earnings
          }
        
          catch {
            var $_earnings_error {
              value = $error.message
            }
          }
        }
      }
    }
  
    var $already {
      value = $credited == false
    }
  }

  response = {
    found          : true
    settled        : true
    already_settled: $already
    topup_id       : $topup.id
    amount_cents   : $topup.amount_cents
  }

  guid = "D2E6K3zV-HB4SBiOeXrOXDZdvN8"
}