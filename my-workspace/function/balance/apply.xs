//  The ONLY way a boost_balance_account's balances change. Writes the next
//  ledger row, then the account.
// 
//  Two protections, both from unique indexes on boost_balance_txn:
//    - idem_key: the same event is never applied twice. A repeat returns
//      {applied: false, duplicate: true} without touching anything.
//    - (account_id, seq): two changes racing on one account can't both land;
//      the second insert fails. Callers that change anything else alongside
//      (an activation, a top-up row) wrap the whole thing in db.transaction so
//      that failure rolls everything back.
// 
//  Balances can never go below 0, and a frozen account (disputed top-up)
//  can't change unless allow_frozen is set (refunds, chargebacks, top-ups
//  already paid for).
function "balance/apply" {
  input {
    int account_id
    text idem_key filters=trim|min:1
    text kind filters=trim
    int paid_delta?
    int credit_delta?
    int feud_id?
    int feud_player_id?
    text boost_key?
    int activation_id?
    int topup_id?
    text note?
    bool allow_frozen?
  }

  stack {
    db.query boost_balance_txn {
      where = $db.boost_balance_txn.idem_key == $input.idem_key
      return = {type: "single"}
    } as $dup
  
    conditional {
      if ($dup != null) {
        return {
          value = {
            applied     : false
            duplicate   : true
            txn_id      : $dup.id
            paid_after  : $dup.paid_after
            credit_after: $dup.credit_after
          }
        }
      }
    }
  
    db.get boost_balance_account {
      field_name = "id"
      field_value = $input.account_id
    } as $account
  
    precondition ($account != null) {
      error_type = "notfound"
      error = "Boost usage not found"
    }
  
    var $blocked {
      value = false
    }
  
    conditional {
      if ($account.frozen && $input.allow_frozen != true) {
        var.update $blocked {
          value = true
        }
      }
    }
  
    precondition ($blocked == false) {
      error_type = "accessdenied"
      error = "Your Boost usage is on hold while a payment is reviewed"
    }
  
    var $paid_delta {
      value = $input.paid_delta|first_notnull:0|to_int
    }
  
    var $credit_delta {
      value = $input.credit_delta|first_notnull:0|to_int
    }
  
    var $paid_after {
      value = ($account.paid_cents|first_notnull:0) + $paid_delta
    }
  
    var $credit_after {
      value = ($account.credit_cents|first_notnull:0) + $credit_delta
    }
  
    precondition ($paid_after >= 0 && $credit_after >= 0) {
      error_type = "inputerror"
      error = "Not enough Boost usage"
    }
  
    var $next_seq {
      value = ($account.seq|first_notnull:0) + 1
    }
  
    db.add boost_balance_txn {
      data = {
        account_id    : $account.id
        seq           : $next_seq
        idem_key      : $input.idem_key
        kind          : $input.kind
        paid_delta    : $paid_delta
        credit_delta  : $credit_delta
        paid_after    : $paid_after
        credit_after  : $credit_after
        feud_id       : $input.feud_id
        feud_player_id: $input.feud_player_id
        boost_key     : $input.boost_key
        activation_id : $input.activation_id
        topup_id      : $input.topup_id
        note          : $input.note
      }
    } as $txn
  
    db.edit boost_balance_account {
      field_name = "id"
      field_value = $account.id
      data = {
        paid_cents  : $paid_after
        credit_cents: $credit_after
        seq         : $next_seq
        updated_at  : "now"|to_timestamp
      }
    } as $_account_after
  }

  response = {
    applied     : true
    duplicate   : false
    txn_id      : $txn.id
    paid_after  : $paid_after
    credit_after: $credit_after
  }

  guid = "UI-VX1Z3JDB-s3dXeMlG4BAVAJg"
}