// Returns normalized seller payout setup status for the authenticated user.
query seller_payout_status verb=GET {
  api_group = "Payment"
  auth = "user"

  input {
  }

  stack {
    db.get user {
      field_name = "id"
      field_value = $auth.id
    } as $user
  
    precondition ($user != null) {
      error_type = "notfound"
      error = "User not found."
    }
  
    var $consumer_id {
      value = ($user.centrobill_consumer_id|first_notnull:"")|trim
    }
  
    var $payment_account_id {
      value = ($user.centrobill_payment_account_id|first_notnull:"")|trim
    }
  
    var $stored_status {
      value = (($user.centrobill_payout_status|first_notnull:"")|to_text)|trim
    }
  
    var $resolved_status {
      value = "not_set"
    }
  
    conditional {
      if ($stored_status == "not_set" || $stored_status == "pending" || $stored_status == "ready" || $stored_status == "error") {
        var.update $resolved_status {
          value = $stored_status
        }
      }
    }
  
    conditional {
      if ($resolved_status == "ready" && ($consumer_id == "" || $payment_account_id == "")) {
        var.update $resolved_status {
          value = "not_set"
        }
      }
    }
  
    var $missing_fields {
      value = []
    }
  
    conditional {
      if ($consumer_id == "") {
        array.push $missing_fields {
          value = "consumer_id"
        }
      }
    }
  
    conditional {
      if ($payment_account_id == "") {
        array.push $missing_fields {
          value = "payment_account_id"
        }
      }
    }
  
    var $is_ready {
      value = $resolved_status == "ready"
    }
  }

  response = {
    status            : $resolved_status
    ready             : $is_ready
    payout_method     : $user.centrobill_payout_method
    consumer_id       : $consumer_id
    payment_account_id: $payment_account_id
    ready_at          : $user.centrobill_payout_ready_at
    last_error        : $user.centrobill_last_error
    missing_fields    : $missing_fields
  }

  guid = "y_1P9mwRGANnpXpgmkFh7mHYnx8"
}