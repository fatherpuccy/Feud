// Master cron: checks orders awaiting confirmation and sends email 1/2/3 based on timestamps
task "cron/process_receipt_confirmation_emails" {
  stack {
    // Tune these if needed
    var $limit {
      value = 50
    }
  
    var $now_ms {
      value = "now"|to_ms
    }
  
    // Pull candidates (stop conditions included)
    db.query feud_order {
      where = ($db.feud_order.status == "awaiting_confirmation") && ($db.feud_order.confirmed_at == null) && ($db.feud_order.dispute_opened_at == null) && ($db.feud_order.confirm_token != "") && ($db.feud_order.winner_email != "") && ($db.feud_order.first_email_at != null)
      sort = {first_email_at: "asc"}
      return = {type: "list", paging: {page: 1, per_page: $limit}}
    } as $orders
  
    var $processed {
      value = 0
    }
  
    var $sent {
      value = 0
    }
  
    var $failed {
      value = []
    }
  
    foreach ($orders) {
      each as $order {
        // best-effort: skip if token expired
        var $exp_ms {
          value = $order.confirm_token_expires_at|to_ms
        }
      
        conditional {
          if ($exp_ms != null && $now_ms > $exp_ms) {
            // token expired -> skip
          }
        
          else {
            // Determine which email to send based on emails_sent_count + timestamps
            var $count {
              value = $order.emails_sent_count|first_notnull:0
            }
          
            var $first_ms {
              value = $order.first_email_at|to_ms
            }
          
            var $last_ms {
              value = $order.last_email_sent_at|to_ms
            }
          
            // Defaults
            var $should_send {
              value = false
            }
          
            var $which {
              value = 0
            }
          
            // Email 1: once now >= first_email_at
            conditional {
              if ($count == 0 && $first_ms != null && $now_ms >= $first_ms) {
                var.update $should_send {
                  value = true
                }
              
                var.update $which {
                  value = 1
                }
              }
            
              elseif ($count == 1 && $last_ms != null && $now_ms >= ($last_ms + 86400000)) {
                // Email 2: 24h after last email
                var.update $should_send {
                  value = true
                }
              
                var.update $which {
                  value = 2
                }
              }
            
              elseif ($count == 2 && $last_ms != null && $now_ms >= ($last_ms + 86400000)) {
                // Email 3: 24h after last email
                var.update $should_send {
                  value = true
                }
              
                var.update $which {
                  value = 3
                }
              }
            }
          
            conditional {
              if ($should_send) {
                // Call the right email function
                conditional {
                  if ($which == 1) {
                    function.run "email/send_confirm_receipt_1" {
                      input = {feud_order_id: $order.id}
                    } as $email_res
                  }
                
                  elseif ($which == 2) {
                    function.run "email/send_confirm_receipt_2" {
                      input = {feud_order_id: $order.id}
                    } as $email_res
                  }
                
                  else {
                    function.run "email/send_confirm_receipt_3" {
                      input = {feud_order_id: $order.id}
                    } as $email_res
                  }
                }
              
                // Track
                var.update $sent {
                  value = $sent + 1
                }
              }
            }
          }
        }
      
        var.update $processed {
          value = $processed + 1
        }
      }
    }
  
    var $out {
      value = {
        ok       : true
        processed: $processed
        sent     : $sent
        limit    : $limit
      }
    }
  }

  schedule = []
  guid = "kQkl_8O52hSqVKtq8jfj9ZmDQRw"
}