// The balance account for a canonical email, created if there is none yet.
// When this call creates it, feud_player_id is linked to it (linked_via).
// Two requests creating the same account at once: the unique email index
// rejects one, which then just reads the row the other created.
function "balance/ensure_account" {
  input {
    text email_canonical filters=trim|lower|min:3
    int feud_player_id
    text linked_via filters=trim
  }

  stack {
    db.query boost_balance_account {
      where = $db.boost_balance_account.email_canonical == $input.email_canonical
      return = {type: "single"}
    } as $existing
  
    var $account_id {
      value = 0
    }
  
    var $created {
      value = false
    }
  
    conditional {
      if ($existing != null) {
        var.update $account_id {
          value = $existing.id
        }
      }
    
      else {
        try_catch {
          try {
            db.add boost_balance_account {
              data = {
                email_canonical: $input.email_canonical
                paid_cents     : 0
                credit_cents   : 0
                seq            : 0
                updated_at     : "now"|to_timestamp
              }
            } as $new_account
          
            var.update $account_id {
              value = $new_account.id
            }
          
            var.update $created {
              value = true
            }
          }
        
          catch {
            db.query boost_balance_account {
              where = $db.boost_balance_account.email_canonical == $input.email_canonical
              return = {type: "single"}
            } as $raced
          
            precondition ($raced != null) {
              error_type = "inputerror"
              error = "Could not set up your Boost usage. Please try again."
            }
          
            var.update $account_id {
              value = $raced.id
            }
          }
        }
      
        conditional {
          if ($created) {
            try_catch {
              try {
                db.add boost_balance_link {
                  data = {
                    feud_player_id: $input.feud_player_id
                    account_id    : $account_id
                    linked_via    : $input.linked_via
                  }
                } as $_link
              }
            
              catch {
                var $_already_linked {
                  value = $error.message
                }
              }
            }
          }
        }
      }
    }
  }

  response = {account_id: $account_id, created: $created}
  guid = "vZ9Wf-Nz7aD_WdnYrrjiL9RD9fk"
}