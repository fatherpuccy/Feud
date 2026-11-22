//  Hourly: turn newly paid boost sales into earnings, handle refunds, and
//  release earnings from the 7-day hold.
// 
//  Only purchases whose Checkout Session matches the payout key's mode are
//  touched: a sandbox key (sk_test_) only sees cs_test_ sessions and the live
//  key only sees cs_live_ ones, so testing never mixes with real money.
//  Does nothing until PAYOUT_PROVIDER_API_KEY is set.
// Run the hourly earnings pass (see task payout/record_earnings). Returns the run summary.
function "payout/run_record_earnings" {
  input {
  }

  stack {
    var $key {
      value = ($env.PAYOUT_PROVIDER_API_KEY|first_notnull:"")|trim
    }
  
    var $summary {
      value = {skipped: "PAYOUT_PROVIDER_API_KEY not set"}
    }
  
    conditional {
      if ($key != "") {
        var $session_prefix {
          value = "cs_live_"
        }
      
        conditional {
          if ($key|starts_with:"sk_test_") {
            var.update $session_prefix {
              value = "cs_test_"
            }
          }
        }
      
        // Only sales paid on or after launch earn payouts. PAYOUTS_START_AT is a
        // millisecond timestamp set when the live key goes in; with a live key
        // and no start date, nothing is recorded, so past sales can't be paid
        // out by accident.
        var $start_ms {
          value = (($env.PAYOUTS_START_AT|first_notnull:"0")|to_text|trim|first_notempty:"0")|to_int
        }
      
        var $recording_allowed {
          value = true
        }
      
        conditional {
          if ($session_prefix == "cs_live_" && $start_ms <= 0) {
            var.update $recording_allowed {
              value = false
            }
          }
        }
      
        var $recorded {
          value = 0
        }
      
        var $failures {
          value = []
        }
      
        // 1. Record earnings for paid sales that don't have any yet
        db.query feud_boost_purchase {
          where = $db.feud_boost_purchase.status == "paid"
          return = {type: "list"}
        } as $packs
      
        db.query feud_boost_combo_purchase {
          where = $db.feud_boost_combo_purchase.status == "paid"
          return = {type: "list"}
        } as $combos
      
        db.query feud_boost_unlimited_purchase {
          where = $db.feud_boost_unlimited_purchase.status == "paid"
          return = {type: "list"}
        } as $passes
      
        var $sales {
          value = []
        }
      
        foreach ($packs) {
          each as $p {
            array.push $sales {
              value = {kind: "pack", row: $p}
            }
          }
        }
      
        foreach ($combos) {
          each as $c {
            array.push $sales {
              value = {kind: "combo", row: $c}
            }
          }
        }
      
        foreach ($passes) {
          each as $u {
            array.push $sales {
              value = {kind: "pass", row: $u}
            }
          }
        }
      
        foreach ($sales) {
          each as $sale {
            var $session_id {
              value = ($sale.row.provider_session_id|first_notnull:"")|to_text
            }
          
            var $intent_id {
              value = ($sale.row.provider_payment_intent_id|first_notnull:"")|to_text
            }
          
            var $sale_paid_at {
              value = $sale.row.paid_at|first_notnull:0
            }
          
            conditional {
              if ($recording_allowed && ($session_id|starts_with:$session_prefix) && $intent_id != "" && $sale_paid_at >= $start_ms) {
                db.query boost_earning {
                  where = $db.boost_earning.purchase_kind == $sale.kind && $db.boost_earning.purchase_id == $sale.row.id && $db.boost_earning.role == "host"
                  return = {type: "count"}
                } as $already
              
                conditional {
                  if ($already == 0) {
                    try_catch {
                      try {
                        function.run "payout/record_sale_earnings" {
                          input = {
                            purchase_kind    : $sale.kind
                            purchase_id      : $sale.row.id
                            feud_id          : $sale.row.feud_id
                            payment_intent_id: $intent_id
                            paid_at          : $sale.row.paid_at
                          }
                        } as $result
                      
                        var.update $recorded {
                          value = $recorded + ($result.created|first_notnull:0)
                        }
                      }
                    
                      catch {
                        array.push $failures {
                          value = {
                            kind       : $sale.kind
                            purchase_id: $sale.row.id
                            error      : $error.message
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      
        // 2. Refunds marked in Feud: unpaid earnings are cancelled, paid ones clawed back
        db.query feud_boost_purchase {
          where = $db.feud_boost_purchase.status == "refunded"
          return = {type: "list"}
        } as $refunded_packs
      
        db.query feud_boost_combo_purchase {
          where = $db.feud_boost_combo_purchase.status == "refunded"
          return = {type: "list"}
        } as $refunded_combos
      
        db.query feud_boost_unlimited_purchase {
          where = $db.feud_boost_unlimited_purchase.status == "refunded"
          return = {type: "list"}
        } as $refunded_passes
      
        var $refunded {
          value = []
        }
      
        foreach ($refunded_packs) {
          each as $p {
            array.push $refunded {
              value = {kind: "pack", id: $p.id}
            }
          }
        }
      
        foreach ($refunded_combos) {
          each as $c {
            array.push $refunded {
              value = {kind: "combo", id: $c.id}
            }
          }
        }
      
        foreach ($refunded_passes) {
          each as $u {
            array.push $refunded {
              value = {kind: "pass", id: $u.id}
            }
          }
        }
      
        var $reversed {
          value = 0
        }
      
        foreach ($refunded) {
          each as $r {
            db.query boost_earning {
              where = $db.boost_earning.purchase_kind == $r.kind && $db.boost_earning.purchase_id == $r.id && ($db.boost_earning.status == "held" || $db.boost_earning.status == "available" || $db.boost_earning.status == "paid")
              return = {type: "list"}
            } as $to_undo
          
            foreach ($to_undo) {
              each as $e {
                var $next_status {
                  value = "reversed"
                }
              
                conditional {
                  if ($e.status == "paid") {
                    var.update $next_status {
                      value = "clawed_back"
                    }
                  }
                }
              
                db.edit boost_earning {
                  field_name = "id"
                  field_value = $e.id
                  data = {status: $next_status}
                } as $undone
              
                var.update $reversed {
                  value = $reversed + 1
                }
              }
            }
          }
        }
      
        // 2b. Boost uses paid from the prepaid balance: earnings for new ones,
        //     undo for refunded top-ups (balance/record_use_earnings).
        var $use_summary {
          value = {}
        }
      
        try_catch {
          try {
            function.run "balance/record_use_earnings" {
              input = {
                session_prefix   : $session_prefix
                start_ms         : $start_ms
                recording_allowed: $recording_allowed
              }
            } as $use_result
          
            var.update $use_summary {
              value = $use_result
            }
          }
        
          catch {
            var.update $use_summary {
              value = {use_error: $error.message}
            }
          }
        }
      
        // 3. Release earnings whose hold is over, re-checking Stripe for refunds
        //    made in the Stripe dashboard that Feud never heard about
        var $now {
          value = "now"|to_timestamp
        }
      
        db.query boost_earning {
          where = $db.boost_earning.status == "held" && $db.boost_earning.available_at <= $now
          return = {type: "list"}
        } as $due
      
        var $released {
          value = 0
        }
      
        foreach ($due) {
          each as $e {
            try_catch {
              try {
                function.run "payout/stripe_request" {
                  input = {path: "/v1/charges/" ~ $e.charge_id}
                } as $charge
              
                var $release_status {
                  value = "available"
                }
              
                conditional {
                  if (($charge.amount_refunded|first_notnull:0) > 0 || $charge.disputed) {
                    var.update $release_status {
                      value = "reversed"
                    }
                  }
                }
              
                db.edit boost_earning {
                  field_name = "id"
                  field_value = $e.id
                  data = {status: $release_status}
                } as $released_row
              
                var.update $released {
                  value = $released + 1
                }
              }
            
              catch {
                array.push $failures {
                  value = {earning_id: $e.id, error: $error.message}
                }
              }
            }
          }
        }
      
        var.update $summary {
          value = {
            mode    : $session_prefix
            start_ms: $start_ms
            allowed : $recording_allowed
            recorded: $recorded
            reversed: $reversed
            released: $released
            failures: $failures
            uses    : $use_summary
            run_at  : $now
          }
        }
      }
    }
  }

  response = $summary
  guid = "RowXuUkfGOEHkvwi5wOaF7M3orY"
}