// Records the platform fee for a feud based on collected payments.
query finalize_game_prizes verb=POST {
  api_group = "Payment"
  auth = "user"

  input {
    // The feud to record platform revenue for
    int feud_id filters=min:1
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found."
    }
  
    // Prevent duplicate revenue entries for the same feud.
    db.query platform_revenue {
      where = $db.platform_revenue.feud_id == $feud.id && $db.platform_revenue.source == "feud_platform_fee"
      return = {type: "list"}
    } as $existing_revenue
  
    precondition (($existing_revenue|count) == 0) {
      error_type = "inputerror"
      error = "Platform revenue already recorded for this feud."
    }
  
    // Sum all held or released payments for this feud.
    db.query feud_payment {
      where = $db.feud_payment.feud_id == $feud.id && ($db.feud_payment.status == "held" || $db.feud_payment.status == "released")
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
      error = "No qualifying payments found for this feud."
    }
  
    var $fee_percent {
      value = $feud.platform_fee_percent|first_notnull:6
    }
  
    var $platform_cut {
      value = $total_collected * ($fee_percent / 100)
    }
  
    conditional {
      if ($currency_info.exponent == 0) {
        var.update $total_collected {
          value = $total_collected|round:0
        }
      
        var.update $platform_cut {
          value = $platform_cut|round:0
        }
      }
    }
  
    db.add platform_revenue {
      data = {
        created_at: now
        feud_id   : $feud.id
        amount    : $platform_cut
        currency  : $currency_info.currency
        source    : "feud_platform_fee"
      }
    } as $platform_revenue_record
  
    var $total_collected_usd_value {
      value = null
    }
  
    var $platform_cut_usd_value {
      value = null
    }
  
    conditional {
      if ($currency_info.currency == "usd") {
        var.update $total_collected_usd_value {
          value = $total_collected
        }
      
        var.update $platform_cut_usd_value {
          value = $platform_cut
        }
      }
    }
  }

  response = {
    feud_id                   : $feud.id
    total_collected_usd       : $total_collected_usd_value
    platform_fee_percent      : $fee_percent
    platform_cut_usd          : $platform_cut_usd_value
    total_collected           : $total_collected
    platform_cut              : $platform_cut
    currency                  : $currency_info.currency
    platform_revenue_record_id: $platform_revenue_record.id
  }
}