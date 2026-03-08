// Sends notification emails to all winners of a specific feud via ZeptoMail.
query debug_notify_winners verb=POST {
  api_group = "Email"
  auth = "user"

  input {
    // The ID of the feud to notify winners for.
    int feud_id {
      table = "feud"
    }
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "notfound"
      error = "Feud not found."
    }
  
    function.run require_seller_auth {
      input = {seller_user_id: $feud.user_id}
    } as $seller_auth
  
    db.query winner {
      where = $db.winner.feud_id == $input.feud_id
      return = {type: "list"}
    } as $winners
  
    var $sent_count {
      value = 0
    }
  
    var $failed {
      value = []
    }
  
    var $winners_total {
      value = $winners|count
    }
  
    foreach ($winners) {
      each as $current {
        conditional {
          if ($current.email|is_empty) {
            array.push $failed {
              value = {winner_id: $current.id, reason: "Missing email"}
            }
          
            continue
          }
        }
      
        var $email_payload {
          value = {
            from    : {
              address: $env.ZEPTO_FROM_EMAIL
              name: $env.ZEPTO_FROM_NAME
            }
            to      : [
                        {
                          email_address: {
                            address: $current.email
                            name: ($current.full_name | first_notempty: $current.email)
                          }
                        }
                      ]
            subject : "You Won! " ~ $feud.title
            htmlbody: "<p>Congratulations! You are a winner in " ~ $feud.title ~ ".</p>"
            textbody: "Congratulations! You are a winner in " ~ $feud.title ~ "."
          }
        }
      
        api.request {
          url = "https://api.zeptomail.ca/v1.1/email"
          method = "POST"
          params = $email_payload
          headers = []
            |push:"Authorization: " ~ $env.ZEPTO_API_KEY
            |push:"Content-Type: application/json"
            |push:"Accept: application/json"
        } as $api_response
      
        conditional {
          if ($api_response.response.status >= 200 && $api_response.response.status < 300) {
            var.update $sent_count {
              value = $sent_count + 1
            }
          }
        
          else {
            array.push $failed {
              value = {
                winner_id: $current.id
                email    : $current.email
                status   : $api_response.response.status
                body     : $api_response.response.result
              }
            }
          }
        }
      }
    }
  }

  response = {
    ok           : true
    feud_id      : $input.feud_id
    winners_total: $winners_total
    sent_count   : $sent_count
    failed       : $failed
  }

  tags = ["email", "feud"]
}