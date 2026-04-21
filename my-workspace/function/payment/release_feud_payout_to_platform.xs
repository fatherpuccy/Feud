// Mark held feud funds as released to the platform (no seller transfer, 100% retained)
function "payment/release_feud_payout_to_platform" {
  input {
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
  
    // Check for existing platform-retain payout to prevent double-release
    db.query feud_payout {
      where = $db.feud_payout.feud_id == $feud.id && $db.feud_payout.status == "released"
      return = {type: "count"}
    } as $existing_payout_count
  
    precondition ($existing_payout_count == 0) {
      error_type = "inputerror"
      error = "Payout already released for this feud"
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
        var.update $total_collected {
          value = $total_collected + ($payment.amount|first_notnull:0)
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
    
      else {
        var.update $total_collected {
          value = $total_collected|round:2
        }
      }
    }
  
    // 100% retained by platform — no external payout call needed
    db.add feud_payout {
      data = {
        feud_id             : $feud.id
        seller_user_id      : $feud.user_id
        total_collected     : $total_collected
        platform_fee        : $total_collected
        seller_amount       : 0
        currency            : $currency_info.currency
        status              : "released"
        provider            : "platform_takeover"
        provider_ref        : "platform_retained:" ~ ($feud.id|to_text)
        provider_status_text: "Dispute — funds retained by platform for fulfillment"
      }
    } as $payout
  
    // Mark all held payments as released
    foreach ($payments) {
      each as $payment {
        db.edit feud_payment {
          field_name = "id"
          field_value = $payment.id
          data = {status: "released"}
        } as $payment
      }
    }
  
    // Record platform revenue (100% of collected funds)
    db.add platform_revenue {
      data = {
        feud_id : $feud.id
        amount  : $total_collected
        currency: $currency_info.currency
        source  : "platform_takeover"
      }
    } as $revenue_record
  }

  response = $payout
  guid = "zlTG3a84tgmDSUlnS5K2T3k4AC4"
}