// Fetch the authenticated seller's live Stripe Connect account status.
query stripe_connect_status verb=GET {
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
      error_type = "inputerror"
      error = "User not found."
    }
  
    var $secret_key {
      value = ($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"")|trim
    }
  
    precondition ($secret_key != "") {
      error_type = "inputerror"
      error = "Payment provider API key is not configured."
    }
  
    var $account_id {
      value = (($user.stripe_account_id|first_notnull:"")|to_text)|trim
    }
  
    conditional {
      if ($account_id == "") {
        var.update $account_id {
          value = (($user.provider_consumer_id|first_notnull:"")|to_text)|trim
        }
      }
    }
  
    conditional {
      if ($account_id == "") {
        return {
          value = {
            connected                     : false
            ready                         : false
            account_id                    : ""
            charges_enabled               : false
            payouts_enabled               : false
            details_submitted             : false
            provider_payout_status        : "not_set"
            provider_consumer_id          : ""
            provider_payout_destination_id: ""
            provider_last_error           : ""
          }
        }
      }
    }
  
    var $account_status {
      value = {response: {status: 0, result: {}}}
    }
  
    api.request {
      url = "https://api.stripe.com/v1/accounts/" ~ $account_id
      method = "GET"
      headers = []
        |push:"Authorization: Bearer " ~ $secret_key
    } as $account_status
  
    conditional {
      if ($account_status.response.status >= 400) {
        db.edit user {
          field_name = "id"
          field_value = $user.id
          data = {
            provider_payout_status  : "error"
            provider_last_error     : (($account_status.response.result.error.message|first_notnull:"")|to_text)|first_notempty:"Stripe account lookup failed."
            provider_payout_ready_at: null
          }
        } as $user
      
        throw {
          name = "PaymentProviderError"
          value = (($account_status.response.result.error.message|first_notnull:"")|to_text)|first_notempty:"Stripe account lookup failed."
        }
      }
    }
  
    var $charges_enabled {
      value = $account_status.response.result.charges_enabled == true
    }
  
    var $payouts_enabled {
      value = $account_status.response.result.payouts_enabled == true
    }
  
    var $details_submitted {
      value = $account_status.response.result.details_submitted == true
    }
  
    var $resolved_status {
      value = ($charges_enabled && $payouts_enabled && $details_submitted) ? "ready" : "pending"
    }
  
    conditional {
      if ($resolved_status == "ready") {
        db.edit user {
          field_name = "id"
          field_value = $user.id
          data = {
            stripe_account_id             : $account_id
            provider_consumer_id          : $account_id
            provider_payout_destination_id: $account_id
            provider_payout_method        : "payment_account_id"
            provider_payout_status        : "ready"
            provider_payout_ready_at      : "now"
            provider_last_error           : ""
          }
        } as $user
      }
    
      else {
        db.edit user {
          field_name = "id"
          field_value = $user.id
          data = {
            stripe_account_id             : $account_id
            provider_consumer_id          : $account_id
            provider_payout_destination_id: $account_id
            provider_payout_method        : "payment_account_id"
            provider_payout_status        : "pending"
            provider_payout_ready_at      : null
            provider_last_error           : ""
          }
        } as $user
      }
    }
  }

  response = {
    connected                     : true
    ready                         : $resolved_status == "ready"
    account_id                    : $account_id
    charges_enabled               : $charges_enabled
    payouts_enabled               : $payouts_enabled
    details_submitted             : $details_submitted
    provider_payout_status        : $resolved_status
    provider_consumer_id          : $account_id
    provider_payout_destination_id: $account_id
    provider_payout_ready_at      : $resolved_status == "ready" ? "now" : null
    provider_last_error           : ""
  }

  guid = "75xW4-8C7MLpNKVMK7WsW6RnIQo"
}