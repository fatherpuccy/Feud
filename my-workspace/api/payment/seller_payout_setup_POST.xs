// Persists seller payout setup details and returns normalized payout status.
query seller_payout_setup verb=POST {
  api_group = "Payment"
  auth = "user"

  input {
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
  
    var $method {
      value = ($input.method|first_notnull:"")|trim
    }
  
    var $consumer_id {
      value = ($input.consumer_id|first_notnull:"")|trim
    }
  
    var $payment_account_id {
      value = ($input.payment_account_id|first_notnull:"")|trim
    }
  
    var $full_name {
      value = ($input.full_name|first_notnull:"")|trim
    }
  
    var $iban {
      value = ($input.iban|first_notnull:"")|trim
    }
  
    var $email {
      value = ($input.email|first_notnull:"")|trim
    }
  
    var $errors {
      value = {}
    }
  
    var $has_errors {
      value = false
    }
  
    var $saved {
      value = false
    }
  
    var $message {
      value = "Payout setup saved."
    }
  
    var $consumer_sync {
      value = {
        ok         : false
        source     : "none"
        consumer_id: ""
        message    : ""
      }
    }
  
    var $effective_consumer_id {
      value = $consumer_id
    }
  
    var $payment_account_sync {
      value = {
        ok                : false
        source            : "none"
        consumer_id       : ""
        payment_account_id: ""
        method            : ""
        message           : ""
      }
    }
  
    var $effective_payment_account_id {
      value = $payment_account_id
    }
  
    conditional {
      if ($method != "payment_account_id" && $method != "sepa") {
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
      if ($method == "payment_account_id") {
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
      }
    
      elseif ($method == "sepa") {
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
          if ($email != "" && ($email|strlen) > 100) {
            var.update $errors {
              value = $errors
                |set:"email":"Email must be 100 characters or fewer."
            }
          
            var.update $has_errors {
              value = true
            }
          }
        }
      }
    }
  
    conditional {
      if ($method == "payment_account_id" && $has_errors != true) {
        function.run "payment/provider_upsert_consumer" {
          input = {user_id: $auth.id, consumer_id_override: $consumer_id}
        } as $consumer_sync
      
        conditional {
          if ($consumer_sync.ok) {
            var.update $effective_consumer_id {
              value = ($consumer_sync.consumer_id|first_notnull:"")|trim
            }
          }
        
          else {
            var.update $errors {
              value = $errors
                |set:"consumer_id":(($consumer_sync.message|first_notnull:"")|to_text)
                |first_notempty:"Unable to create or reuse payment provider consumer."
            }
          
            var.update $has_errors {
              value = true
            }
          }
        }
      }
    }
  
    conditional {
      if ($method == "payment_account_id" && $has_errors != true) {
        function.run "payment/provider_validate_payout_destination" {
          input = {
            user_id           : $auth.id
            consumer_id       : $effective_consumer_id
            payment_account_id: $payment_account_id
          }
        } as $payment_account_sync
      
        conditional {
          if ($payment_account_sync.ok) {
            var.update $effective_payment_account_id {
              value = ($payment_account_sync.payment_account_id|first_notnull:"")|trim
            }
          }
        
          else {
            var.update $errors {
              value = $errors
                |set:"payment_account_id":(($payment_account_sync.message|first_notnull:"")|to_text)
                |first_notempty:"Unable to verify payment provider payout destination."
            }
          
            var.update $has_errors {
              value = true
            }
          }
        }
      }
    }
  
    conditional {
      if ($has_errors) {
        var.update $message {
          value = "Validation failed. Review highlighted fields."
        }
      }
    
      else {
        conditional {
          if ($method == "payment_account_id") {
            db.edit user {
              field_name = "id"
              field_value = $auth.id
              data = {
                provider_payout_method        : "payment_account_id"
                provider_consumer_id          : $effective_consumer_id
                provider_payout_destination_id: $effective_payment_account_id
                provider_payout_status        : "ready"
                provider_payout_ready_at      : "now"
                provider_last_error           : ""
              }
            } as $user
          }
        
          elseif ($method == "sepa") {
            db.edit user {
              field_name = "id"
              field_value = $auth.id
              data = {
                provider_payout_method        : "sepa"
                provider_consumer_id          : ""
                provider_payout_destination_id: ""
                provider_payout_status        : "pending"
                provider_payout_ready_at      : null
                provider_last_error           : ""
              }
            } as $user
          }
        }
      
        var.update $saved {
          value = true
        }
      }
    }
  
    var $final_consumer_id {
      value = ($user.provider_consumer_id|first_notnull:"")|trim
    }
  
    var $final_payment_account_id {
      value = ($user.provider_payout_destination_id|first_notnull:"")|trim
    }
  
    var $resolved_status {
      value = (($user.provider_payout_status|first_notnull:"not_set")|to_text)|trim
    }
  
    conditional {
      if ($resolved_status != "not_set" && $resolved_status != "pending" && $resolved_status != "ready" && $resolved_status != "error") {
        var.update $resolved_status {
          value = "not_set"
        }
      }
    }
  
    conditional {
      if ($resolved_status == "ready" && ($final_consumer_id == "" || $final_payment_account_id == "")) {
        var.update $resolved_status {
          value = "not_set"
        }
      }
    }
  
    var $missing_fields {
      value = []
    }
  
    conditional {
      if ($final_consumer_id == "") {
        array.push $missing_fields {
          value = "consumer_id"
        }
      }
    }
  
    conditional {
      if ($final_payment_account_id == "") {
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
    saved             : $saved
    message           : $message
    errors            : $errors
    status            : $resolved_status
    ready             : $is_ready
    payout_method     : $user.provider_payout_method
    consumer_id       : $final_consumer_id
    payment_account_id: $final_payment_account_id
    ready_at          : $user.provider_payout_ready_at
    last_error        : $user.provider_last_error
    missing_fields    : $missing_fields
  }

  guid = "Ft7E_-DWFJWHjZcc8GFEg-SmvkA"
}