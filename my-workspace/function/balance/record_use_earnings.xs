//  Hourly (from payout/run_record_earnings): earnings from prepaid usage
//  top-ups, and their undo when a top-up is refunded or lost to a dispute.
// 
//  Since 2026-12-16 (user's rule) the host earns when the player PAYS, not
//  when boosts are used: each paid top-up earns the host of the feud it was
//  bought in 60% of net (balance/record_topup_earnings). settle_topup records
//  that right away; this pass catches any it missed (Stripe not settled yet,
//  an error). Boost uses earn nothing more, so their slices are just marked
//  done. Free credit never earns anyone anything.
function "balance/record_use_earnings" {
  input {
    text session_prefix filters=trim
    int start_ms?
    bool recording_allowed?
  }

  stack {
    var $recorded {
      value = 0
    }
  
    var $reversed {
      value = 0
    }
  
    var $skipped {
      value = 0
    }
  
    var $failures {
      value = []
    }
  
    // 1. Earnings from refunded top-ups (or lost disputes) are cancelled, or
    //    clawed back if already paid.
    db.query boost_balance_topup {
      where = $db.boost_balance_topup.status == "refunded"
      return = {type: "list"}
    } as $refunded_topups
  
    foreach ($refunded_topups) {
      each as $rt {
        var $rt_charge {
          value = ($rt.charge_id|first_notnull:"")|to_text
        }
      
        conditional {
          if ($rt_charge != "") {
            db.query boost_earning {
              where = ($db.boost_earning.purchase_kind == "topup" || $db.boost_earning.purchase_kind == "use") && $db.boost_earning.charge_id == $rt_charge && ($db.boost_earning.status == "held" || $db.boost_earning.status == "available" || $db.boost_earning.status == "paid")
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
                } as $_undone
              
                var.update $reversed {
                  value = $reversed + 1
                }
              }
            }
          }
        }
      }
    }
  
    // 2. Paid top-ups without earnings yet (normally recorded at payment).
    conditional {
      if ($input.recording_allowed) {
        var $start_ms {
          value = $input.start_ms|first_notnull:0
        }
      
        db.query boost_balance_topup {
          where = $db.boost_balance_topup.status == "paid" && $db.boost_balance_topup.paid_at >= $start_ms
          sort = {boost_balance_topup.id: "asc"}
          return = {type: "list"}
        } as $paid_topups
      
        foreach ($paid_topups) {
          each as $tp {
            var $tp_session {
              value = ($tp.provider_session_id|first_notnull:"")|to_text
            }
          
            var $tp_mode_ok {
              value = $tp_session|starts_with:$input.session_prefix
            }
          
            conditional {
              if ($tp_mode_ok) {
                db.query boost_earning {
                  where = $db.boost_earning.purchase_kind == "topup" && $db.boost_earning.purchase_id == $tp.id && $db.boost_earning.role == "host"
                  return = {type: "count"}
                } as $tp_done
              
                conditional {
                  if ($tp_done == 0) {
                    try_catch {
                      try {
                        function.run "balance/record_topup_earnings" {
                          input = {topup_id: $tp.id}
                        } as $tp_result
                      
                        conditional {
                          if ($tp_result.status == "recorded") {
                            var.update $recorded {
                              value = $recorded + 1
                            }
                          }
                        
                          else {
                            var.update $skipped {
                              value = $skipped + 1
                            }
                          }
                        }
                      }
                    
                      catch {
                        array.push $failures {
                          value = {topup_id: $tp.id, error: $error.message}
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
    }
  
    // 3. Boost uses no longer earn: close any open slices.
    db.query boost_balance_spend {
      where = $db.boost_balance_spend.earning_done == null || $db.boost_balance_spend.earning_done == false
      return = {type: "list"}
    } as $open_slices
  
    foreach ($open_slices) {
      each as $slice {
        db.edit boost_balance_spend {
          field_name = "id"
          field_value = $slice.id
          data = {earning_done: true}
        } as $_slice_done
      }
    }
  }

  response = {
    use_recorded: $recorded
    use_reversed: $reversed
    use_skipped : $skipped
    use_failures: $failures
  }

  guid = "ookTEP4uaIUDycCVj9vh5uSLNBc"
}
