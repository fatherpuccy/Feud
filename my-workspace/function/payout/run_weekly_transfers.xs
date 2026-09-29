// Weekly (Mondays 14:00 UTC): pay every host and referrer their available
// boost earnings, then send what's left of Feud's available balance to
// Feud's bank, keeping back whatever is still owed to hosts.
// Requires Feud's own Stripe payouts to be set to manual.
// Does nothing until PAYOUT_PROVIDER_API_KEY is set.
// Run the weekly payout pass (see task payout/weekly_transfers). Returns the run summary.
function "payout/run_weekly_transfers" {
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
        db.query boost_earning {
          where = $db.boost_earning.status == "available" || ($db.boost_earning.status == "clawed_back" && ($db.boost_earning.clawback_payout_id == null || $db.boost_earning.clawback_payout_id == 0))
          return = {type: "list"}
        } as $open_rows
      
        // One entry per recipient and currency, tracked as ",id:cur," text
        var $seen {
          value = ","
        }
      
        var $results {
          value = []
        }
      
        foreach ($open_rows) {
          each as $row {
            var $seen_key {
              value = ($row.recipient_user_id|to_text) ~ ":" ~ $row.currency ~ ","
            }
          
            conditional {
              if (($seen|contains:"," ~ $seen_key) == false) {
                var.update $seen {
                  value = $seen ~ $seen_key
                }
              
                try_catch {
                  try {
                    function.run "payout/pay_recipient" {
                      input = {user_id: $row.recipient_user_id, currency: $row.currency}
                    } as $paid
                  
                    array.push $results {
                      value = {
                        user_id : $row.recipient_user_id
                        currency: $row.currency
                        result  : $paid
                      }
                    }
                  }
                
                  catch {
                    array.push $results {
                      value = {
                        user_id : $row.recipient_user_id
                        currency: $row.currency
                        error   : $error.message
                      }
                    }
                  }
                }
              }
            }
          }
        }
      
        // Feud's remainder: available balance minus everything still owed
        var $feud_payouts {
          value = []
        }
      
        try_catch {
          try {
            function.run "payout/stripe_request" {
              input = {path: "/v1/balance"}
            } as $balance
          
            foreach ($balance.available) {
              each as $b {
                db.query boost_earning {
                  where = $db.boost_earning.currency == $b.currency && ($db.boost_earning.status == "held" || $db.boost_earning.status == "available")
                  return = {type: "list"}
                } as $owed_rows
              
                var $reserve {
                  value = 0
                }
              
                foreach ($owed_rows) {
                  each as $o {
                    var.update $reserve {
                      value = $reserve + $o.amount_cents
                    }
                  }
                }
              
                var $feud_amount {
                  value = $b.amount - $reserve
                }
              
                conditional {
                  if ($feud_amount >= 100) {
                    try_catch {
                      try {
                        function.run "payout/stripe_request" {
                          input = {
                            path           : "/v1/payouts"
                            method         : "POST"
                            idempotency_key: "feud-payout-" ~ $b.currency ~ "-" ~ ("now"|to_ms|to_text)
                            params         : {}|set:"amount":($feud_amount|to_text)|set:"currency":$b.currency|set:"description":"Feud weekly payout"
                          }
                        } as $feud_payout
                      
                        array.push $feud_payouts {
                          value = {
                            currency    : $b.currency
                            amount_cents: $feud_amount
                            payout_id   : $feud_payout.id
                          }
                        }
                      }
                    
                      catch {
                        array.push $feud_payouts {
                          value = {
                            currency    : $b.currency
                            amount_cents: $feud_amount
                            error       : $error.message
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        
          catch {
            array.push $feud_payouts {
              value = {error: $error.message}
            }
          }
        }
      
        var.update $summary {
          value = {
            recipients  : $results
            feud_payouts: $feud_payouts
            run_at      : "now"|to_timestamp
          }
        }
      }
    }
  }

  response = $summary
  guid = "DL7zkbj9FHWLjtj9wVgPXNqrGbM"
}
