// Fetch Stripe Connect account status for the seller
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
      error = "User not found"
    }
  
    conditional {
      if ($user.stripe_account_id == null || $user.stripe_account_id == "") {
        return {
          value = {connected: false}
        }
      }
    }
  
    api.request {
      url = "https://api.stripe.com/v1/accounts/" ~ $user.stripe_account_id
      method = "GET"
      headers = []
        |push:"Authorization: Bearer " ~ $env.STRIPE_SECRET_KEY
    } as $account_status
  
    conditional {
      if ($account_status.status_code >= 400) {
        throw {
          name = "StripeAPIError"
          value = $account_status.body.error.message
            |first_notnull:"Stripe account lookup failed"
        }
      }
    }
  }

  response = {
    connected        : true
    account_id       : $user.stripe_account_id
    charges_enabled  : $account_status.response.result.charges_enabled
    payouts_enabled  : $account_status.response.result.payouts_enabled
    details_submitted: $account_status.response.result.details_submitted
  }
}