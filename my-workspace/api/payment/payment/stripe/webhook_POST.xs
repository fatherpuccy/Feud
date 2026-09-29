//  Stripe webhook receiver for Boost purchases.
// 
//  Security model: this endpoint treats its own request body as UNTRUSTED. The
//  only thing it takes from the payload is a session id, which it then looks up
//  directly against Stripe using the secret key before anything is credited
//  (see functions/payment/43_boost_settle_session.xs). A forged POST to this URL
//  therefore cannot mint boosts — the worst it can do is make the server ask
//  Stripe about a session id, and Stripe will not report an unpaid session as
//  paid. Delivery is also deduplicated on Stripe's event id.
query "payment/stripe/webhook" verb=POST {
  api_group = "Payment"

  input {
    // Stripe event envelope
    text id? filters=trim
  
    text type? filters=trim
    json data?
  }

  stack {
    var $event_id {
      value = $input.id|first_notnull:""
    }
  
    var $event_type {
      value = $input.type|first_notnull:""
    }
  
    var $object {
      value = $input.data.object
    }
  
    var $session_id {
      value = ($object.id|first_notnull:"")|to_text
    }
  
    // Ignore anything that is not a Checkout Session we could act on.
    conditional {
      if ($session_id == "") {
        return {
          value = {
            received: true
            handled : false
            reason  : "no_session_id"
          }
        }
      }
    }
  
    // Deduplicate on Stripe's event id. The unique index on webhook_event.event_id
    // is the real guard: a redelivery loses the insert race and exits here.
    var $is_duplicate {
      value = false
    }
  
    conditional {
      if ($event_id != "") {
        try_catch {
          try {
            db.add webhook_event {
              data = {
                event_id   : $event_id
                event_type : $event_type
                entity_type: "boost_checkout_session"
                raw_payload: $object
              }
            } as $_event
          }
        
          catch {
            var.update $is_duplicate {
              value = true
            }
          }
        }
      }
    }
  
    conditional {
      if ($is_duplicate) {
        return {
          value = {
            received: true
            handled : false
            reason  : "duplicate_event"
          }
        }
      }
    }
  
    var $handled {
      value = false
    }
  
    var $result {
      value = null
    }
  
    conditional {
      if ($event_type == "checkout.session.completed" || $event_type == "checkout.session.async_payment_succeeded") {
        // Re-verifies with Stripe and credits at most once.
        try_catch {
          try {
            function.run "payment/boost_settle_session" {
              input = {session_id: $session_id}
            } as $settlement
          
            var.update $result {
              value = $settlement
            }
          
            var.update $handled {
              value = true
            }
          }
        
          catch {
            // Unknown session ids and transient Stripe errors must not 500 the
            // webhook, or Stripe will retry forever on an event we can't use.
            var.update $result {
              value = {error: $error.message|first_notnull:"settle_failed"}
            }
          }
        }
      }
    
      elseif ($event_type == "charge.refunded") {
        // For this event data.object is a Charge, so $session_id holds its ch_ id.
        // Re-verified with Stripe inside the function; a full refund marks the
        // purchase refunded so payouts cancel or claw back the host's share.
        try_catch {
          try {
            function.run "payment/boost_mark_refunded" {
              input = {charge_id: $session_id}
            } as $refund_result

            var.update $result {
              value = $refund_result
            }

            var.update $handled {
              value = $refund_result.marked
            }
          }

          catch {
            var.update $result {
              value = {error: $error.message|first_notnull:"refund_mark_failed"}
            }
          }
        }
      }

      elseif ($event_type == "checkout.session.expired") {
        db.query feud_boost_purchase {
          where = $db.feud_boost_purchase.provider_session_id == $session_id
          return = {type: "single"}
        } as $purchase
      
        conditional {
          if ($purchase != null && $purchase.status == "pending") {
            db.edit feud_boost_purchase {
              field_name = "id"
              field_value = $purchase.id
              data = {status: "expired"}
            } as $_expired
          
            var.update $handled {
              value = true
            }
          }
        }
      
        // This session may instead be a Combo purchase (see
        // feud_boost_combo_purchase / tables/46_boost_combo.xs), which has no
        // row in feud_boost_purchase.
        conditional {
          if ($purchase == null) {
            db.query feud_boost_combo_purchase {
              where = $db.feud_boost_combo_purchase.provider_session_id == $session_id
              return = {type: "single"}
            } as $combo_purchase
          
            conditional {
              if ($combo_purchase != null && $combo_purchase.status == "pending") {
                db.edit feud_boost_combo_purchase {
                  field_name = "id"
                  field_value = $combo_purchase.id
                  data = {status: "expired"}
                } as $_combo_expired
              
                var.update $handled {
                  value = true
                }
              }
            }
          
            // Or an Unlimited Boost Pass (see feud_boost_unlimited_purchase /
            // tables/48_boost_unlimited_pass.xs). "expired" here is the
            // abandoned checkout session, not a pass running out of hours —
            // a pass that simply lapses keeps status "paid" and is judged by
            // its expires_at alone.
            conditional {
              if ($combo_purchase == null) {
                db.query feud_boost_unlimited_purchase {
                  where = $db.feud_boost_unlimited_purchase.provider_session_id == $session_id
                  return = {type: "single"}
                } as $pass_purchase
              
                conditional {
                  if ($pass_purchase != null && $pass_purchase.status == "pending") {
                    db.edit feud_boost_unlimited_purchase {
                      field_name = "id"
                      field_value = $pass_purchase.id
                      data = {status: "expired"}
                    } as $_pass_expired
                  
                    var.update $handled {
                      value = true
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  response = {received: true, handled: $handled, result: $result}
  guid = "IxKLDhYFiqynm13O8sPsPMpFB0w"
}