// Mark held feud funds as released to the platform (no seller transfer)
function "payment/release_feud_payout_to_platform" {
  input {
    // Feud id to release funds for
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
  
    conditional {
      if ($currency_info.exponent == 0) {
        var.update $total_collected {
          value = $total_collected|round:0
        }
      }
    }
  
    db.add feud_payout {
      data = {
        feud_id        : $feud.id
        seller_user_id : $feud.user_id
        total_collected: $total_collected
        platform_fee   : $total_collected
        seller_amount  : 0
        currency       : $currency_info.currency
        status         : "released"
        provider       : "platform_takeover"
        provider_ref   : "platform_retained:" ~ ($feud.id|to_text)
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
