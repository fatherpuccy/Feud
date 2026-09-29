// Mark a boost purchase refunded after Stripe reports a refund on its charge
// (charge.refunded webhook). Like settlement, it trusts nothing from the event
// body except the charge id: the charge is re-read from Stripe, and only a
// FULL refund flips the purchase. The payout job then cancels the earnings, or
// claws them back from the next payout if they were already paid.
function "payment/boost_mark_refunded" {
  input {
    text charge_id filters=trim|min:1
  }

  stack {
    precondition (($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"") != "") {
      error_type = "inputerror"
      error = "Payment provider is not configured"
    }

    api.request {
      url = "https://api.stripe.com/v1/charges/" ~ $input.charge_id
      method = "GET"
      headers = []
        |push:"Authorization: Bearer " ~ $env.PAYMENT_PROVIDER_API_KEY
        |push:"Accept: application/json"
    } as $stripe_response

    precondition ($stripe_response.response.status >= 200 && $stripe_response.response.status < 300) {
      error_type = "inputerror"
      error = "Stripe charge lookup failed"
    }

    var $charge {
      value = $stripe_response.response.result
    }

    // Partial refunds don't cancel a boost purchase
    conditional {
      if ($charge.refunded != true) {
        return {
          value = {marked: false, reason: "not fully refunded"}
        }
      }
    }

    var $intent_id {
      value = ($charge.payment_intent|first_notnull:"")|to_text
    }

    precondition ($intent_id != "") {
      error_type = "inputerror"
      error = "Refunded charge has no payment intent"
    }

    var $marked {
      value = null
    }

    db.query feud_boost_purchase {
      where = $db.feud_boost_purchase.provider_payment_intent_id == $intent_id
      return = {type: "single"}
    } as $pack

    conditional {
      if ($pack != null) {
        conditional {
          if ($pack.status == "paid") {
            db.edit feud_boost_purchase {
              field_name = "id"
              field_value = $pack.id
              data = {status: "refunded"}
            } as $_pack

            var.update $marked {
              value = {kind: "pack", id: $pack.id}
            }
          }
        }
      }
    }

    conditional {
      if ($marked == null) {
        db.query feud_boost_combo_purchase {
          where = $db.feud_boost_combo_purchase.provider_payment_intent_id == $intent_id
          return = {type: "single"}
        } as $combo

        conditional {
          if ($combo != null) {
            conditional {
              if ($combo.status == "paid") {
                db.edit feud_boost_combo_purchase {
                  field_name = "id"
                  field_value = $combo.id
                  data = {status: "refunded"}
                } as $_combo

                var.update $marked {
                  value = {kind: "combo", id: $combo.id}
                }
              }
            }
          }
        }
      }
    }

    conditional {
      if ($marked == null) {
        db.query feud_boost_unlimited_purchase {
          where = $db.feud_boost_unlimited_purchase.provider_payment_intent_id == $intent_id
          return = {type: "single"}
        } as $pass

        conditional {
          if ($pass != null) {
            conditional {
              if ($pass.status == "paid") {
                db.edit feud_boost_unlimited_purchase {
                  field_name = "id"
                  field_value = $pass.id
                  data = {status: "refunded"}
                } as $_pass

                var.update $marked {
                  value = {kind: "pass", id: $pass.id}
                }
              }
            }
          }
        }
      }
    }
  }

  response = {marked: $marked != null, purchase: $marked}
  guid = "V4ibiChVtEbmNBk5Evrb13dQ6go"
}
