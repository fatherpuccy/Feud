// Create or refresh a Stripe Connect onboarding link for the seller
query stripe_connect_onboarding verb=POST {
  api_group = "Payment"
  auth = "user"

  input {
    // URL to return after onboarding
    text return_url filters=trim|min:1
  
    // URL to refresh onboarding if the user abandons
    text refresh_url filters=trim|min:1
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
  
    var $account_id {
      value = $user.stripe_account_id
    }
  
    conditional {
      if ($account_id == null) {
        var $account_create {
          value = {
            response: {result: {id: null}}
            body    : {error: {message: "Stripe account creation failed"}}
          }
        }
      
        try_catch {
          try {
            api.request {
              url = "https://api.stripe.com/v1/accounts"
              method = "POST"
              params = {}
                |set:"type":"express"
                |set:"email":$user.email
                |set:"metadata[user_id]":$user.id
                |set:"capabilities[card_payments][requested]":"true"
                |set:"capabilities[transfers][requested]":"true"
              headers = []
                |push:"Authorization: Bearer " ~ $env.STRIPE_SECRET_KEY
                |push:"Content-Type: application/x-www-form-urlencoded"
            } as $account_create
          }
        
          catch {
            throw {
              name = "StripeAPIError"
              value = $error.message
                |first_notnull:"Stripe account creation failed"
            }
          }
        }
      
        precondition ($account_create.response.result.id != null) {
          error_type = "inputerror"
          error = $account_create.body.error.message
            |first_notnull:"Stripe account creation failed"
        }
      
        var $account_id {
          value = $account_create.response.result.id
        }
      
        db.edit user {
          field_name = "id"
          field_value = $user.id
          data = {stripe_account_id: $account_id}
        } as $user
      }
    
      elseif ($account_id == "") {
        var $account_create {
          value = {
            response: {result: {id: null}}
            body    : {error: {message: "Stripe account creation failed"}}
          }
        }
      
        try_catch {
          try {
            api.request {
              url = "https://api.stripe.com/v1/accounts"
              method = "POST"
              params = {}
                |set:"type":"express"
                |set:"email":$user.email
                |set:"metadata[user_id]":$user.id
                |set:"capabilities[card_payments][requested]":"true"
                |set:"capabilities[transfers][requested]":"true"
              headers = []
                |push:"Authorization: Bearer " ~ $env.STRIPE_SECRET_KEY
                |push:"Content-Type: application/x-www-form-urlencoded"
            } as $account_create
          }
        
          catch {
            throw {
              name = "StripeAPIError"
              value = $error.message
                |first_notnull:"Stripe account creation failed"
            }
          }
        }
      
        precondition ($account_create.response.result.id != null) {
          error_type = "inputerror"
          error = $account_create.body.error.message
            |first_notnull:"Stripe account creation failed"
        }
      
        var $account_id {
          value = $account_create.response.result.id
        }
      
        db.edit user {
          field_name = "id"
          field_value = $user.id
          data = {stripe_account_id: $account_id}
        } as $user
      }
    }
  
    var $account_link {
      value = {
        response: {result: {url: null}}
        body    : {error: {message: "Stripe account link failed"}}
      }
    }
  
    try_catch {
      try {
        api.request {
          url = "https://api.stripe.com/v1/account_links"
          method = "POST"
          params = {}
            |set:"account":$account_id
            |set:"refresh_url":$input.refresh_url
            |set:"return_url":$input.return_url
            |set:"type":"account_onboarding"
          headers = []
            |push:"Authorization: Bearer " ~ $env.STRIPE_SECRET_KEY
            |push:"Content-Type: application/x-www-form-urlencoded"
        } as $account_link
      }
    
      catch {
        throw {
          name = "StripeAPIError"
          value = $error.message
            |first_notnull:"Stripe account link failed"
        }
      }
    }
  
    precondition ($account_link.response.result.url != null) {
      error_type = "inputerror"
      error = $account_link.body.error.message
        |first_notnull:"Stripe account link failed"
    }
  
    var $account_status {
      value = {
        response: {result: {}}
        body    : {error: {message: "Stripe account lookup failed"}}
      }
    }
  
    try_catch {
      try {
        api.request {
          url = "https://api.stripe.com/v1/accounts/" ~ $account_id
          method = "GET"
          headers = []
            |push:"Authorization: Bearer " ~ $env.STRIPE_SECRET_KEY
        } as $account_status
      }
    
      catch {
        throw {
          name = "StripeAPIError"
          value = $error.message
            |first_notnull:"Stripe account lookup failed"
        }
      }
    }
  
    precondition ($account_status.response.result != null) {
      error_type = "inputerror"
      error = $account_status.body.error.message
        |first_notnull:"Stripe account lookup failed"
    }
  }

  response = {
    account_link     : $account_link
    account_id       : $account_id
    charges_enabled  : $account_status.response.result.charges_enabled
    payouts_enabled  : $account_status.response.result.payouts_enabled
    details_submitted: $account_status.response.result.details_submitted
  }
}