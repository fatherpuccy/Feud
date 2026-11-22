//  Which boost balance a player may use (docs/boost_balance_spec.md 3.6).
// 
//  status:
//    "linked"      — the player is linked to an account and may use it
//    "needs_proof" — an account exists for their email, but this player must
//                    prove it's theirs (password of a linked player, see
//                    balance/link_with_password) before seeing or using it
//    "none"        — no account for their email yet (created on first top-up)
//    "no_email"    — the player has no email, so can't have a balance
// 
//  A player signed in with the same Google account as a player already linked
//  is linked here automatically: Google has already proved who they are.
function "balance/player_account" {
  input {
    int feud_player_id
  }

  stack {
    db.get feud_player {
      field_name = "id"
      field_value = $input.feud_player_id
    } as $player
  
    precondition ($player != null) {
      error_type = "notfound"
      error = "Player not found"
    }
  
    var $email_key {
      value = ($player.email_canonical|first_notnull:"")|to_text|trim
    }
  
    var $raw_email {
      value = ($player.email|first_notnull:"")|to_text|trim
    }
  
    // Rows from before 2026-11-02 have no stored canonical email.
    conditional {
      if ($email_key == "" && $raw_email != "") {
        function.run "email/canonicalize" {
          input = {email: $raw_email}
        } as $canon
      
        var.update $email_key {
          value = ($canon.canonical|first_notnull:"")|to_text|trim
        }
      }
    }
  
    var $status {
      value = "no_email"
    }
  
    var $account_id {
      value = 0
    }
  
    db.query boost_balance_link {
      where = $db.boost_balance_link.feud_player_id == $player.id
      return = {type: "single"}
    } as $link
  
    conditional {
      if ($link != null) {
        var.update $status {
          value = "linked"
        }
      
        var.update $account_id {
          value = $link.account_id
        }
      }
    
      elseif ($email_key != "") {
        db.query boost_balance_account {
          where = $db.boost_balance_account.email_canonical == $email_key
          return = {type: "single"}
        } as $by_email
      
        conditional {
          if ($by_email == null) {
            var.update $status {
              value = "none"
            }
          }
        
          else {
            var.update $status {
              value = "needs_proof"
            }
          
            var.update $account_id {
              value = $by_email.id
            }
          
            var $google_sub {
              value = ($player.google_sub|first_notnull:"")|to_text|trim
            }
          
            conditional {
              if ($google_sub != "") {
                db.query boost_balance_link {
                  where = $db.boost_balance_link.account_id == $by_email.id
                  return = {type: "list"}
                } as $account_links
              
                var $google_match_id {
                  value = 0
                }
              
                foreach ($account_links) {
                  each as $al {
                    conditional {
                      if ($google_match_id == 0) {
                        db.get feud_player {
                          field_name = "id"
                          field_value = $al.feud_player_id
                        } as $linked_player
                      
                        conditional {
                          if ($linked_player != null) {
                            var $linked_sub {
                              value = ($linked_player.google_sub|first_notnull:"")|to_text|trim
                            }
                          
                            conditional {
                              if ($linked_sub == $google_sub) {
                                var.update $google_match_id {
                                  value = $linked_player.id
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              
                conditional {
                  if ($google_match_id > 0) {
                    // A second request may have linked this player already;
                    // the unique index then rejects this one, which is fine.
                    try_catch {
                      try {
                        db.add boost_balance_link {
                          data = {
                            feud_player_id       : $player.id
                            account_id           : $by_email.id
                            linked_via           : "google"
                            proved_with_player_id: $google_match_id
                          }
                        } as $_new_link
                      }
                    
                      catch {
                        var $_link_race {
                          value = $error.message
                        }
                      }
                    }
                  
                    var.update $status {
                      value = "linked"
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  
    var $paid_cents {
      value = 0
    }
  
    var $credit_cents {
      value = 0
    }
  
    var $frozen {
      value = false
    }
  
    // Balances are only revealed to a linked player.
    conditional {
      if ($status == "linked" && $account_id > 0) {
        db.get boost_balance_account {
          field_name = "id"
          field_value = $account_id
        } as $account
      
        conditional {
          if ($account != null) {
            var.update $paid_cents {
              value = $account.paid_cents|first_notnull:0
            }
          
            var.update $credit_cents {
              value = $account.credit_cents|first_notnull:0
            }
          
            var.update $frozen {
              value = $account.frozen == true
            }
          }
        }
      }
    }
  
    var $total_cents {
      value = $paid_cents + $credit_cents
    }

    // What the usage bar counts down from: the total right after the most
    // recent money in — any entry that added to paid money or free credit (a
    // top-up, a referral or milestone credit, a gift from the Feud team).
    // Spends since then shrink the bar; the next money in fills it again.
    var $full_cents {
      value = $total_cents
    }

    conditional {
      if ($status == "linked" && $account_id > 0) {
        db.query boost_balance_txn {
          where = $db.boost_balance_txn.account_id == $account_id && ($db.boost_balance_txn.paid_delta > 0 || $db.boost_balance_txn.credit_delta > 0)
          sort = {boost_balance_txn.seq: "desc"}
          return = {type: "single"}
        } as $last_in

        conditional {
          if ($last_in != null) {
            var $after_last_in {
              value = ($last_in.paid_after|first_notnull:0) + ($last_in.credit_after|first_notnull:0)
            }

            conditional {
              if ($after_last_in > $full_cents) {
                var.update $full_cents {
                  value = $after_last_in
                }
              }
            }
          }
        }
      }
    }
  }

  response = {
    status         : $status
    account_id     : $account_id
    email_canonical: $email_key
    paid_cents     : $paid_cents
    credit_cents   : $credit_cents
    total_cents    : $total_cents
    full_cents     : $full_cents
    frozen         : $frozen
  }

  guid = "d5728hyTgpDnwl7CsST0wrCIljU"
}