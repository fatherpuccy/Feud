// Returns supported seller payout setup methods for the current migration phase.
query seller_payout_methods verb=GET {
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
  
    var $methods {
      value = []
    }
  
    array.push $methods {
      value = {
        method             : "payment_account_id"
        label              : "Provider Account IDs (Recommended)"
        description        : "Use your existing payment provider consumer ID and payment account ID."
        required_fields_csv: "consumer_id,payment_account_id"
      }
    }
  
    array.push $methods {
      value = {
        method             : "sepa"
        label              : "SEPA Bank Account"
        description        : "Provide SEPA payout details (stored as pending until provider flow is completed)."
        required_fields_csv: "full_name,iban,email"
      }
    }
  }

  response = {
    default_method: "payment_account_id"
    current_method: $user.provider_payout_method
    methods       : $methods
  }

  guid = "b4Yi0y3iheFzt7JUiTB05okezsU"
}