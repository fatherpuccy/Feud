// Pay one host or referrer everything they're owed in one currency: all
// available earnings minus any clawbacks from refunds after an earlier payout.
// Skips (and keeps accumulating) when they have no payout-ready Stripe account
// or when clawbacks cancel out what's owed.
function "payout/pay_recipient" {
  input {
    int user_id
    text currency filters=trim|lower
  }

  stack {
    db.get user {
      field_name = "id"
      field_value = $input.user_id
      output = ["id", "stripe_account_id"]
    } as $user
  
    var $account_id {
      value = ($user.stripe_account_id|first_notnull:"")|trim
    }
  
    conditional {
      if ($account_id == "") {
        return {
          value = {status: "skipped", reason: "no payout account"}
        }
      }
    }
  
    function.run "payout/stripe_request" {
      input = {path: "/v1/accounts/" ~ $account_id}
    } as $account
  
    conditional {
      if ($account.payouts_enabled != true || $account.capabilities.transfers != "active") {
        return {
          value = {
            status: "skipped"
            reason: "payout account not ready"
          }
        }
      }
    }
  
    db.query boost_earning {
      where = $db.boost_earning.recipient_user_id == $input.user_id && $db.boost_earning.currency == $input.currency && $db.boost_earning.status == "available"
      sort = {boost_earning.id: "asc"}
      return = {type: "list"}
    } as $earnings
  
    db.query boost_earning {
      where = $db.boost_earning.recipient_user_id == $input.user_id && $db.boost_earning.currency == $input.currency && $db.boost_earning.status == "clawed_back" && ($db.boost_earning.clawback_payout_id == null || $db.boost_earning.clawback_payout_id == 0)
      return = {type: "list"}
    } as $clawbacks
  
    var $owed {
      value = 0
    }
  
    var $last_earning_id {
      value = 0
    }
  
    foreach ($earnings) {
      each as $e {
        var.update $owed {
          value = $owed + $e.amount_cents
        }
      
        var.update $last_earning_id {
          value = $e.id
        }
      }
    }
  
    foreach ($clawbacks) {
      each as $c {
        var.update $owed {
          value = $owed - $c.amount_cents
        }
      }
    }
  
    // Stripe's minimum transfer is 1 unit; anything smaller waits for next week
    conditional {
      if ($owed < 100) {
        return {
          value = {
            status    : "skipped"
            reason    : "owed below minimum"
            owed_cents: $owed
          }
        }
      }
    }
  
    // Same batch of earnings always yields the same key, so a retried run
    // can't pay twice
    var $idempotency_key {
      value = "boost-payout-" ~ ($input.user_id|to_text) ~ "-" ~ $input.currency ~ "-" ~ ($last_earning_id|to_text) ~ "-" ~ (($earnings|count)|to_text)
    }
  
    db.query host_payout {
      where = $db.host_payout.idempotency_key == $idempotency_key
      return = {type: "single"}
    } as $prior
  
    conditional {
      if ($prior != null) {
        conditional {
          if ($prior.status == "paid") {
            return {
              value = {
                status   : "skipped"
                reason   : "batch already paid"
                payout_id: $prior.id
              }
            }
          }
        }
      }
    }
  
    var $payout {
      value = $prior
    }
  
    conditional {
      if ($payout == null) {
        db.add host_payout {
          data = {
            recipient_user_id     : $input.user_id
            destination_account_id: $account_id
            amount_cents          : $owed
            currency              : $input.currency
            status                : "pending"
            idempotency_key       : $idempotency_key
          }
        } as $new_payout
      
        var.update $payout {
          value = $new_payout
        }
      }
    }
  
    var $result {
      value = null
    }
  
    try_catch {
      try {
        function.run "payout/stripe_request" {
          input = {
            path           : "/v1/transfers"
            method         : "POST"
            idempotency_key: $idempotency_key
            params         : {}|set:"amount":($owed|to_text)|set:"currency":$input.currency|set:"destination":$account_id|set:"description":"Feud boost earnings"|set:"metadata[host_payout_id]":($payout.id|to_text)|set:"metadata[user_id]":($input.user_id|to_text)
          }
        } as $transfer
      
        db.edit host_payout {
          field_name = "id"
          field_value = $payout.id
          data = {
            status              : "paid"
            provider_transfer_id: $transfer.id
            paid_at             : "now"|to_timestamp
            error               : null
          }
        } as $paid_payout
      
        foreach ($earnings) {
          each as $e {
            db.edit boost_earning {
              field_name = "id"
              field_value = $e.id
              data = {status: "paid", payout_id: $payout.id}
            } as $paid_earning
          }
        }
      
        foreach ($clawbacks) {
          each as $c {
            db.edit boost_earning {
              field_name = "id"
              field_value = $c.id
              data = {clawback_payout_id: $payout.id}
            } as $recovered
          }
        }
      
        var.update $result {
          value = {
            status      : "paid"
            payout_id   : $payout.id
            amount_cents: $owed
            transfer_id : $transfer.id
          }
        }
      }
    
      catch {
        db.edit host_payout {
          field_name = "id"
          field_value = $payout.id
          data = {
            status: "failed"
            error : $error.message|first_notnull:"Transfer failed."
          }
        } as $failed_payout
      
        var.update $result {
          value = {
            status   : "failed"
            payout_id: $payout.id
            error    : $error.message
          }
        }
      }
    }
  }

  response = $result
  guid = "6aVyq6Qk5hwj-xmHMEWigVgv4lg"
}