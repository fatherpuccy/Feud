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
  
    // Fast early exit — avoids acquiring a transaction lock for already-finalised feuds.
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
      value = $feud.platform_fee_percent|first_notnull:10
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
  
    db.transaction {
      stack {
        // Re-check inside the transaction lock to close the TOCTOU race window.
        // Two simultaneous callers will both pass the early exit above, but only
        // one can hold the row lock here; the second will see the committed row.
        db.query platform_revenue {
          where = $db.platform_revenue.feud_id == $feud.id && $db.platform_revenue.source == "feud_platform_fee"
          return = {type: "list"}
        } as $existing_revenue_locked
      
        precondition (($existing_revenue_locked|count) == 0) {
          error_type = "inputerror"
          error = "Platform revenue already recorded for this feud."
        }
      
        // Initialise record to null so the response field is safe when platform_cut == 0
        var $platform_revenue_record {
          value = null
        }
      
        // Only insert a revenue record when there is actually revenue to record.
        // Avoids polluting the audit log with $0 entries for free or fully-refunded feuds.
        conditional {
          if ($platform_cut > 0) {
            db.add platform_revenue {
              data = {
                created_at: now
                feud_id   : $feud.id
                amount    : $platform_cut
                currency  : $currency_info.currency
                source    : "feud_platform_fee"
              }
            } as $inserted_revenue
          
            var.update $platform_revenue_record {
              value = $inserted_revenue
            }
          }
        }
      }
    }
  
    // Update seller's precomputed revenue totals — keeps get_logged_in_user to a single DB read.
    var $seller_net {
      value = $total_collected - $platform_cut
    }
  
    db.get user {
      field_name = "id"
      field_value = $feud.user_id
    } as $seller
  
    var $rev_map {
      value = $seller.total_revenue_by_currency|first_notnull:{}
    }
  
    var $usd_rev {
      value = $rev_map.usd|first_notnull:0
    }
  
    var $eur_rev {
      value = $rev_map.eur|first_notnull:0
    }
  
    var $gbp_rev {
      value = $rev_map.gbp|first_notnull:0
    }
  
    var $cad_rev {
      value = $rev_map.cad|first_notnull:0
    }
  
    var $aud_rev {
      value = $rev_map.aud|first_notnull:0
    }
  
    var $jpy_rev {
      value = $rev_map.jpy|first_notnull:0
    }
  
    var $cny_rev {
      value = $rev_map.cny|first_notnull:0
    }
  
    conditional {
      if ($currency_info.currency == "eur") {
        var.update $eur_rev {
          value = $eur_rev + $seller_net
        }
      }
    
      elseif ($currency_info.currency == "gbp") {
        var.update $gbp_rev {
          value = $gbp_rev + $seller_net
        }
      }
    
      elseif ($currency_info.currency == "cad") {
        var.update $cad_rev {
          value = $cad_rev + $seller_net
        }
      }
    
      elseif ($currency_info.currency == "aud") {
        var.update $aud_rev {
          value = $aud_rev + $seller_net
        }
      }
    
      elseif ($currency_info.currency == "jpy") {
        var.update $jpy_rev {
          value = $jpy_rev + $seller_net
        }
      }
    
      elseif ($currency_info.currency == "cny") {
        var.update $cny_rev {
          value = $cny_rev + $seller_net
        }
      }
    
      else {
        var.update $usd_rev {
          value = $usd_rev + $seller_net
        }
      }
    }
  
    var $new_rev_map {
      value = {
        usd: $usd_rev
        eur: $eur_rev
        gbp: $gbp_rev
        cad: $cad_rev
        aud: $aud_rev
        jpy: $jpy_rev
        cny: $cny_rev
      }
    }
  
    db.query feud {
      where = $db.feud.user_id == $feud.user_id
      return = {type: "count"}
    } as $seller_feud_count
  
    db.edit user {
      field_name = "id"
      field_value = $feud.user_id
      data = {
        total_revenue_by_currency: $new_rev_map
        total_feuds              : $seller_feud_count
      }
    } as $__
  
    function.run "utils/log_audit_event" {
      input = {
        user_id    : $auth.id
        endpoint   : "finalize_game_prizes"
        feud_id    : $feud.id
        action     : "finalize_game_prizes"
        after_state: {
        platform_cut   : $platform_cut
        seller_net     : $seller_net
        currency       : $currency_info.currency
        total_collected: $total_collected
      }
      }
    } as $__
  }

  response = {
    feud_id                   : $feud.id
    platform_fee_percent      : $fee_percent
    total_collected           : $total_collected
    platform_cut              : $platform_cut
    currency                  : $currency_info.currency
    platform_revenue_record_id: $platform_revenue_record.id
  }

  guid = "V2FhnUQNdjbJNqRUplLkEp6LpFo"
}