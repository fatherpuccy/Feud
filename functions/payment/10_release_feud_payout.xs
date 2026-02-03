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
      field_value = $feud.user_id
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
  
    function.run "payment/normalize_currency" {
      input = {currency: $feud.entry_fee_currency}
    } as $currency_info
  
    var $total_collected {
      value = 0
    }
  
    var $currency_mismatch {
      value = false
    }
  
    foreach ($payments) {
      each as $payment {
        var $payment_amount {
          value = $payment.amount
        }
      
        math.add $total_collected {
          value = $payment_amount
        }
      
        conditional {
          if (($payment.currency|first_notnull:$currency_info.currency) != $currency_info.currency) {
            var.update $currency_mismatch {
              value = true
            }
          }
        }
      }
    }
  
    precondition ($currency_mismatch != true) {
      error_type = "inputerror"
      error = "Mixed payment currencies are not supported"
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
  
    conditional {
      if ($currency_info.exponent == 0) {
        var.update $total_collected {
          value = $total_collected|round:0
        }
      
        var.update $platform_fee {
          value = $platform_fee|round:0
        }
      
        var.update $seller_amount {
          value = $seller_amount|round:0
        }
      }
    }
  
    var $currency_multiplier {
      value = 100
    }
  
    conditional {
      if ($currency_info.exponent == 0) {
        var.update $currency_multiplier {
          value = 1
        }
      }
    }
  
    var $seller_amount_cents {
      value = ($seller_amount * $currency_multiplier)|round:0
    }
  
    var $stripe_response {
      value = {}
    }
  
    api.request {
      url = "https://api.stripe.com/v1/transfers"
      method = "POST"
      params = {}
        |set:"amount":$seller_amount_cents
        |set:"currency":$currency_info.currency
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
  
    var $total_collected_usd_value {
      value = null
    }
  
    var $platform_fee_usd_value {
      value = null
    }
  
    var $seller_amount_usd_value {
      value = null
    }
  
    conditional {
      if ($currency_info.currency == "usd") {
        var.update $total_collected_usd_value {
          value = $total_collected
        }
      
        var.update $platform_fee_usd_value {
          value = $platform_fee
        }
      
        var.update $seller_amount_usd_value {
          value = $seller_amount
        }
      }
    }
  
    db.add feud_payout {
      data = {
        feud_id            : $feud.id
        seller_user_id     : $feud.seller_user_id
        total_collected_usd: $total_collected_usd_value
        platform_fee_usd   : $platform_fee_usd_value
        seller_amount_usd  : $seller_amount_usd_value
        total_collected    : $total_collected
        platform_fee       : $platform_fee
        seller_amount      : $seller_amount
        currency           : $currency_info.currency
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