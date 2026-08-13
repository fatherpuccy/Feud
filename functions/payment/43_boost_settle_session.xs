// Settle a Boost checkout session: verify with Stripe, then credit once.
//
// Safe to call any number of times, from anywhere, by anyone who knows a
// session id. All three of these must hold before a single boost is credited:
//   1. we have a pending purchase row we created ourselves for that session id
//   2. Stripe itself reports the session as paid
//   3. the amount and currency Stripe collected match what we recorded
// credited_at is the idempotency latch, so the webhook and the browser
// returning from Checkout can both call this and only one credit lands.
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
            // Already settled — return the same shape without crediting again.
            //
            // Tested as > 0, not != null, for the same reason as the
            // single-boost path below: an uncredited row stores credited_at
            // as 0, and 0 != null is true.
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
                  data = {
                    status: "pending"
                  }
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

            // Data-driven, exactly like feud/boost_grant_welcome: the combo
            // never lists its own boost_keys, so "every enabled boost_type
            // row for this combo's game" IS the combo's contents.
            var $combo_credited {
              value = []
            }

            conditional {
              if ($combo != null) {
                db.query boost_type {
                  where = $db.boost_type.game_id == $combo.game_id && $db.boost_type.enabled == true
                  sort = {boost_type.sort_order: "asc"}
                  return = {type: "list"}
                } as $combo_catalogue

                foreach ($combo_catalogue) {
                  each as $combo_boost {
                    function.run "payment/boost_credit" {
                      input = {
                        feud_id       : $settled_combo_purchase.feud_id
                        feud_player_id: $settled_combo_purchase.feud_player_id
                        boost_key     : $combo_boost.boost_key
                        quantity      : $settled_combo_purchase.quantity_per_boost
                        reason        : "purchase"
                        note          : "stripe combo:" ~ $input.session_id
                      }
                    } as $combo_credit_result

                    array.push $combo_credited {
                      value = {
                        boost_key: $combo_boost.boost_key
                        balance  : $combo_credit_result.balance
                      }
                    }
                  }
                }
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
      }
    }

    precondition ($purchase != null) {
      error_type = "notfound"
      error = "Unknown checkout session"
    }

    // Already settled — return the same shape without crediting again.
    //
    // Tested as > 0, not != null: an uncredited row stores credited_at as 0,
    // and 0 != null is true, which would make every fresh purchase look
    // already-settled and silently skip the credit.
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
          data = {
            status: "pending"
          }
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
