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
      error = "No qualifying payments found for this feud."
    }
  
    var $fee_percent {
      value = $feud.platform_fee_percent|first_notnull:6
    }
  
    var $platform_cut {
      value = $total_collected * ($fee_percent / 100)
    }
  
    db.add platform_revenue {
      data = {
        created_at: now
        feud_id   : $feud.id
        amount    : $platform_cut
        source    : "feud_platform_fee"
      }
    } as $platform_revenue_record
  }

  response = {
    feud_id                   : $feud.id
    total_collected_usd       : $total_collected
    platform_fee_percent      : $fee_percent
    platform_cut_usd          : $platform_cut
    platform_revenue_record_id: $platform_revenue_record.id
  }
}