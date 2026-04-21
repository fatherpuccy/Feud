// Validate a seller payout destination against provider payment accounts and persist it.
function "payment/provider_validate_payout_destination" {
  input {
    int user_id filters=min:1 {
      table = "user"
    }
  
    text consumer_id filters=trim|min:5|max:36
    text payment_account_id filters=trim|min:36|max:36
  }

  stack {
    db.get user {
      field_name = "id"
      field_value = $input.user_id
    } as $user
  
    precondition ($user != null) {
      error_type = "notfound"
      error = "User not found."
    }
  
    var $api_key {
      value = ($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"")|trim
    }
  
    precondition ($api_key != "") {
      error_type = "inputerror"
      error = "Payment provider API key is not configured."
    }
  
    var $base_url {
      value = ($env.PAYMENT_PROVIDER_API_BASE_URL|first_notnull:"https://stage.api.centrobill.com")|trim
    }
  
    var $consumer_id {
      value = ($input.consumer_id|first_notnull:"")|trim
    }
  
    var $payment_account_id {
      value = ($input.payment_account_id|first_notnull:"")|trim
    }
  
    var $normalized_payment_account_id {
      value = ($payment_account_id|to_lower)|trim
    }
  
    var $result {
      value = {
        ok                : false
        source            : "none"
        consumer_id       : $consumer_id
        payment_account_id: ""
        method            : ""
        message           : ""
      }
    }
  
    var $list_accounts {
      value = {response: {status: 0, result: []}}
    }
  
    try_catch {
      try {
        api.request {
          url = $base_url ~ "/consumer/" ~ $consumer_id ~ "/paymentAccounts"
          method = "GET"
          headers = []
            |push:"Authorization: " ~ $api_key
            |push:"Content-Type: application/json"
            |push:"Accept: application/json"
        } as $list_accounts
      }
    
      catch {
        var.update $list_accounts {
          value = ```
            {
              response: {
                status: 0
                result: {message: $error.message}
              }
            }
            ```
        }
      }
    }
  
    conditional {
      if ($list_accounts.response.status >= 200 && $list_accounts.response.status < 300) {
        var $accounts {
          value = $list_accounts.response.result|first_notnull:[]
        }
      
        conditional {
          if ($accounts.paymentAccountId != null) {
            var.update $accounts {
              value = []|push:$accounts
            }
          }
        }
      
        var $matched {
          value = false
        }
      
        var $matched_account_id {
          value = ""
        }
      
        var $matched_method {
          value = ""
        }
      
        var $matched_disabled {
          value = false
        }
      
        foreach ($accounts) {
          each as $account {
            var $candidate_id {
              value = (($account.paymentAccountId|first_notnull:"")|to_text|to_lower)|trim
            }
          
            conditional {
              if ($candidate_id == $normalized_payment_account_id) {
                var.update $matched {
                  value = true
                }
              
                var.update $matched_account_id {
                  value = (($account.paymentAccountId|first_notnull:"")|to_text)|trim
                }
              
                var.update $matched_method {
                  value = (($account.method|first_notnull:"")|to_text)|trim
                }
              
                var.update $matched_disabled {
                  value = $account.disabled == true
                }
              }
            }
          }
        }
      
        conditional {
          if ($matched && $matched_disabled != true) {
            db.edit user {
              field_name = "id"
              field_value = $user.id
              data = {
                provider_payout_destination_id: $matched_account_id
                provider_last_error           : ""
              }
            } as $user
          
            var.update $result {
              value = {
                ok                : true
                source            : "validated"
                consumer_id       : $consumer_id
                payment_account_id: $matched_account_id
                method            : $matched_method
                message           : "Provider payout destination validated."
              }
            }
          }
        
          elseif ($matched && $matched_disabled) {
            var.update $result {
              value = {
                ok                : false
                source            : "disabled"
                consumer_id       : $consumer_id
                payment_account_id: ""
                method            : $matched_method
                message           : "Provider payout destination is disabled."
              }
            }
          }
        
          else {
            var.update $result {
              value = {
                ok                : false
                source            : "not_found"
                consumer_id       : $consumer_id
                payment_account_id: ""
                method            : ""
                message           : "Payment account ID was not found for this consumer."
              }
            }
          }
        }
      }
    
      else {
        var $provider_error_message {
          value = (($list_accounts.response.result.message|first_notnull:"")|to_text)|trim
        }
      
        conditional {
          if ($provider_error_message == "") {
            var.update $provider_error_message {
              value = "Unable to verify provider payout destination."
            }
          }
        }
      
        var.update $result {
          value = {
            ok                : false
            source            : "lookup_failed"
            consumer_id       : $consumer_id
            payment_account_id: ""
            method            : ""
            message           : $provider_error_message
          }
        }
      }
    }
  
    conditional {
      if ($result.ok != true) {
        db.edit user {
          field_name = "id"
          field_value = $user.id
          data = {
            provider_last_error   : $result.message
            provider_payout_status: "error"
          }
        } as $user
      }
    }
  }

  response = $result
  guid = "GRNscjETb18oySkpzdO6XgzP8eA"
}