// Refund all held payments for a feud
function "payment/refund_feud_payments" {
  input {
    // Feud id to refund
    int feud_id
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }
  
    db.query feud_payment {
      where = $db.feud_payment.feud_id == $feud.id && $db.feud_payment.status == "held"
      return = {type: "list"}
    } as $payments
  
    foreach ($payments) {
      each as $payment {
        api.request {
          url = "https://api.stripe.com/v1/refunds"
          method = "POST"
          params = {}
            |set:"payment_intent":$payment.provider_ref
            |set:"metadata[feud_id]":$feud.id
          headers = []
            |push:"Authorization: Bearer " ~ $env.STRIPE_SECRET_KEY
            |push:"Content-Type: application/x-www-form-urlencoded"
        } as $refund_response
      
        conditional {
          if ($refund_response.status_code >= 400) {
            throw {
              name = "StripeAPIError"
              value = $refund_response.body.error.message
                |first_notnull:"Stripe refund failed"
            }
          }
        }
      
        db.edit feud_payment {
          field_name = "id"
          field_value = $payment.id
          data = {status: "refunded"}
        } as $payment
      
        conditional {
          if ($payment.entry_id != null) {
            db.get feud_entry {
              field_name = "id"
              field_value = $payment.entry_id
            } as $entry
          
            conditional {
              if ($entry != null && $entry.status != "paid") {
                db.edit feud_entry {
                  field_name = "id"
                  field_value = $payment.entry_id
                  data = {status: "refunded"}
                } as $entry
              }
            }
          }
        }
      }
    }
  }

  response = {refunded: true}
}