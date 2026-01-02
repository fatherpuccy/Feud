// Release held funds to the seller via Stripe Connect
function "payment/release_feud_payout" {
  input {
    // Feud id to release payout for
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
  
    db.get user {
      field_name = "id"
      field_value = $feud.seller_user_id
    } as $seller
  
    precondition ($seller != null) {
      error_type = "inputerror"
      error = "Seller not found"
    }
  
    precondition ($seller.stripe_account_id != null) {
      error_type = "inputerror"
      error = "Seller does not have a Stripe account"
    }
  
    db.query feud_payment {
      where = $db.feud_payment.feud_id == $feud.id && $db.feud_payment.status == "held"
      return = {type: "list"}
    } as $payments
  
    var $total_collected {
      value = 0
    }
  
    foreach ($payments) {
      each as $payment {
        math.add $total_collected {
          value = $payment.amount_usd
        }
      }
    }
  
    precondition ($total_collected > 0) {
      error_type = "inputerror"
      error = "No held payments found"
    }
  
    var $platform_fee {
      value = $total_collected * 0.06
    }
  
    var $seller_amount {
      value = $total_collected - $platform_fee
    }
  
    var $seller_amount_cents {
      value = ($seller_amount * 100)|round:0
    }
  
    var $stripe_response {
      value = {}
    }
  
    api.request {
      url = "https://api.stripe.com/v1/transfers"
      method = "POST"
      params = {}
        |set:"amount":$seller_amount_cents
        |set:"currency":"usd"
        |set:"destination":$seller.stripe_account_id
        |set:"metadata[feud_id]":$feud.id
      headers = []
        |push:"Authorization: Bearer " ~ $env.STRIPE_SECRET_KEY
        |push:"Content-Type: application/x-www-form-urlencoded"
    } as $stripe_response
  
    conditional {
      if ($stripe_response.status_code >= 400) {
        throw {
          name = "StripeAPIError"
          value = $stripe_response.body.error.message
            |first_notnull:"Stripe transfer failed"
        }
      }
    }
  
    db.add feud_payout {
      data = {
        feud_id            : $feud.id
        seller_user_id     : $feud.seller_user_id
        total_collected_usd: $total_collected
        platform_fee_usd   : $platform_fee
        seller_amount_usd  : $seller_amount
        status             : "released"
        provider_ref       : $stripe_response.response.result.id
      }
    } as $payout
  
    foreach ($payments) {
      each as $payment {
        db.edit feud_payment {
          field_name = "id"
          field_value = $payment.id
          data = {status: "released"}
        } as $payment
      }
    }
  }

  response = $payout
}