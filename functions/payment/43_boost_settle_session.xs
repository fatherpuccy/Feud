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
