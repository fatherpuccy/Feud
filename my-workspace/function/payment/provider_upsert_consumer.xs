// Create or reuse a payment provider consumer for a seller and persist the consumer id.
function "payment/provider_upsert_consumer" {
  input {
    int user_id filters=min:1 {
      table = "user"
    }
  
    text consumer_id_override? filters=trim|min:5|max:36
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
  
    var $stored_consumer_id {
      value = ($user.provider_consumer_id|first_notnull:"")|trim
    }
  
    var $override_consumer_id {
      value = ($input.consumer_id_override|first_notnull:"")|trim
    }
  
    var $candidate_consumer_id {
      value = $override_consumer_id
    }
  
    conditional {
      if ($candidate_consumer_id == "") {
        var.update $candidate_consumer_id {
          value = $stored_consumer_id
        }
      }
    }
  
    var $result {
      value = {
        ok         : false
        source     : "none"
        consumer_id: ""
        message    : ""
      }
    }
  
    conditional {
      if ($candidate_consumer_id != "") {
        var $lookup {
          value = {response: {status: 0, result: {}}}
        }
      
        try_catch {
          try {
            api.request {
              url = $base_url ~ "/consumer/" ~ $candidate_consumer_id
              method = "GET"
              headers = []
                |push:"Authorization: " ~ $api_key
                |push:"Content-Type: application/json"
                |push:"Accept: application/json"
            } as $lookup
          }
        
          catch {
            var.update $lookup {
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
          if ($lookup.response.status >= 200 && $lookup.response.status < 300 && $lookup.response.result.id != null) {
            db.edit user {
              field_name = "id"
              field_value = $user.id
              data = {
                provider_consumer_id: $lookup.response.result.id|to_text
                provider_last_error : ""
              }
            } as $user
          
            var.update $result {
              value = {
                ok         : true
                source     : "existing"
                consumer_id: ($lookup.response.result.id|to_text)|trim
                message    : "Existing provider consumer reused."
              }
            }
          }
        }
      }
    }
  
    conditional {
      if ($result.ok != true) {
        var $external_id {
          value = "feud_user_" ~ ($user.id|to_text)
        }
      
        var $payload {
          value = {externalId: $external_id}
        }
      
        var $username {
          value = ($user.username|first_notnull:"")|trim
        }
      
        var $email {
          value = ($user.email|first_notnull:"")|trim
        }
      
        var $first_name {
          value = ($user.first_name|first_notnull:"")|trim
        }
      
        var $last_name {
          value = ($user.last_name|first_notnull:"")|trim
        }
      
        conditional {
          if ($username != "") {
            var.update $payload {
              value = $payload|set:"username":$username
            }
          }
        }
      
        conditional {
          if ($email != "") {
            var.update $payload {
              value = $payload|set:"email":$email
            }
          }
        }
      
        conditional {
          if ($first_name != "") {
            var.update $payload {
              value = $payload|set:"firstName":$first_name
            }
          }
        }
      
        conditional {
          if ($last_name != "") {
            var.update $payload {
              value = $payload|set:"lastName":$last_name
            }
          }
        }
      
        var $create_consumer {
          value = {response: {status: 0, result: {}}}
        }
      
        try_catch {
          try {
            api.request {
              url = $base_url ~ "/consumer"
              method = "POST"
              params = $payload
              headers = []
                |push:"Authorization: " ~ $api_key
                |push:"Content-Type: application/json"
                |push:"Accept: application/json"
            } as $create_consumer
          }
        
          catch {
            var.update $create_consumer {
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
          if ($create_consumer.response.status >= 200 && $create_consumer.response.status < 300 && $create_consumer.response.result.id != null) {
            db.edit user {
              field_name = "id"
              field_value = $user.id
              data = {
                provider_consumer_id: ($create_consumer.response.result.id|to_text)|trim
                provider_last_error : ""
              }
            } as $user
          
            var.update $result {
              value = {
                ok         : true
                source     : "created"
                consumer_id: ($create_consumer.response.result.id|to_text)|trim
                message    : "Provider consumer created."
              }
            }
          }
        
          else {
            var $provider_error_message {
              value = (($create_consumer.response.result.message|first_notnull:"")|to_text)|trim
            }
          
            conditional {
              if ($provider_error_message == "") {
                var.update $provider_error_message {
                  value = "Provider consumer upsert failed."
                }
              }
            }
          
            db.edit user {
              field_name = "id"
              field_value = $user.id
              data = {
                provider_last_error   : $provider_error_message
                provider_payout_status: "error"
              }
            } as $user
          
            var.update $result {
              value = {
                ok         : false
                source     : "failed"
                consumer_id: ""
                message    : $provider_error_message
              }
            }
          }
        }
      }
    }
  }

  response = $result
  guid = "N5GRUDbfu71JWpebjJqt9OD1G1Y"
}