//  Pay for one boost use from a balance: free credit first, then paid money.
//  The paid part is drawn from the oldest top-ups first (FIFO), and each slice
//  is recorded in boost_balance_spend so the hourly earnings job can pay the
//  host of feud_id their share of that money.
// 
//  Call inside the same db.transaction as the activation it pays for: if the
//  balance write loses a race, everything rolls back and nothing fires.
function "balance/spend" {
  input {
    int account_id
    int price_cents filters=min:1
    int feud_id
    int feud_player_id
    text boost_key filters=trim
    int activation_id
  }

  stack {
    db.get boost_balance_account {
      field_name = "id"
      field_value = $input.account_id
    } as $account
  
    precondition ($account != null) {
      error_type = "notfound"
      error = "Boost usage not found"
    }
  
    var $credit_available {
      value = $account.credit_cents|first_notnull:0
    }
  
    var $credit_part {
      value = $input.price_cents
    }
  
    conditional {
      if ($credit_available < $input.price_cents) {
        var.update $credit_part {
          value = $credit_available
        }
      }
    }
  
    var $paid_part {
      value = $input.price_cents - $credit_part
    }
  
    function.run "balance/apply" {
      input = {
        account_id    : $account.id
        idem_key      : "spend:" ~ ($input.activation_id|to_text)
        kind          : "spend"
        paid_delta    : 0 - $paid_part
        credit_delta  : 0 - $credit_part
        feud_id       : $input.feud_id
        feud_player_id: $input.feud_player_id
        boost_key     : $input.boost_key
        activation_id : $input.activation_id
      }
    } as $applied
  
    conditional {
      if ($applied.applied && $paid_part > 0) {
        db.query boost_balance_topup {
          where = $db.boost_balance_topup.account_id == $account.id && $db.boost_balance_topup.status == "paid" && $db.boost_balance_topup.remaining_cents > 0
          sort = {boost_balance_topup.id: "asc"}
          return = {type: "list"}
        } as $lots
      
        var $left {
          value = $paid_part
        }
      
        foreach ($lots) {
          each as $lot {
            conditional {
              if ($left > 0) {
                var $lot_remaining {
                  value = $lot.remaining_cents|first_notnull:0
                }
              
                var $take {
                  value = $left
                }
              
                conditional {
                  if ($lot_remaining < $left) {
                    var.update $take {
                      value = $lot_remaining
                    }
                  }
                }
              
                conditional {
                  if ($take > 0) {
                    db.edit boost_balance_topup {
                      field_name = "id"
                      field_value = $lot.id
                      data = {remaining_cents: $lot_remaining - $take}
                    } as $_lot_after
                  
                    db.add boost_balance_spend {
                      data = {
                        txn_id       : $applied.txn_id
                        topup_id     : $lot.id
                        feud_id      : $input.feud_id
                        activation_id: $input.activation_id
                        amount_cents : $take
                      }
                    } as $_slice
                  
                    var.update $left {
                      value = $left - $take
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

  response = {
    applied     : $applied.applied
    credit_part : $credit_part
    paid_part   : $paid_part
    paid_after  : $applied.paid_after
    credit_after: $applied.credit_after
  }

  guid = "U8y4JNmlElS1QQaX2zdLtoiEzG0"
}