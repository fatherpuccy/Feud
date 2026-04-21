// Validate seller payout setup payload before persistence/migration wiring.
query "payout_setup/validate" verb=POST {
  api_group = "Payment"
  auth = "user"

  input {
    // Supported methods for the current migration phase.
    text method filters=trim
  
    // Method: payment_account_id
    text consumer_id? filters=trim|min:5|max:36
  
    text payment_account_id? filters=trim|min:36|max:36
  
    // Method: sepa
    text full_name? filters=trim|min:1|max:64
  
    text iban? filters=trim|min:5|max:34
    email email? filters=trim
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
  
    var $errors {
      value = {}
    }
  
    var $has_errors {
      value = false
    }
  
    var $normalized_payload {
      value = {}
    }
  
    conditional {
      if ($input.method != "payment_account_id" && $input.method != "sepa") {
        var.update $errors {
          value = $errors
            |set:"method":"Select a supported payout method."
        }
      
        var.update $has_errors {
          value = true
        }
      }
    }
  
    conditional {
      if ($input.method == "payment_account_id") {
        var $consumer_id {
          value = $input.consumer_id|trim
        }
      
        var $payment_account_id {
          value = $input.payment_account_id|trim
        }
      
        conditional {
          if ($consumer_id|is_empty) {
            var.update $errors {
              value = $errors
                |set:"consumer_id":"Consumer ID is required."
            }
          
            var.update $has_errors {
              value = true
            }
          }
        }
      
        conditional {
          if ($payment_account_id|is_empty) {
            var.update $errors {
              value = $errors
                |set:"payment_account_id":"Payment account ID is required."
            }
          
            var.update $has_errors {
              value = true
            }
          }
        }
      
        conditional {
          if ($has_errors != true) {
            var.update $normalized_payload {
              value = {
                consumer_id       : $consumer_id
                payment_account_id: $payment_account_id
              }
            }
          }
        }
      }
    
      elseif ($input.method == "sepa") {
        var $full_name {
          value = $input.full_name|trim
        }
      
        var $iban {
          value = $input.iban|trim
        }
      
        var $email {
          value = $input.email|trim
        }
      
        conditional {
          if ($full_name|is_empty) {
            var.update $errors {
              value = $errors
                |set:"full_name":"Full name is required."
            }
          
            var.update $has_errors {
              value = true
            }
          }
        }
      
        conditional {
          if ($iban|is_empty) {
            var.update $errors {
              value = $errors|set:"iban":"IBAN is required."
            }
          
            var.update $has_errors {
              value = true
            }
          }
        }
      
        conditional {
          if ($email|is_empty) {
            var.update $errors {
              value = $errors
                |set:"email":"Email is required for SEPA setup."
            }
          
            var.update $has_errors {
              value = true
            }
          }
        }
      
        conditional {
          if ($has_errors != true) {
            var.update $normalized_payload {
              value = {full_name: $full_name, iban: $iban, email: $email}
            }
          }
        }
      }
    }
  }

  response = {
    valid             : $has_errors != true
    method            : $input.method
    errors            : $errors
    normalized_payload: $normalized_payload
  }

  guid = "TL6y8BIWj65joEY4V_BM7Idxpj8"
}