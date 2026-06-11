// Sends notification emails to all winners of a specific feud via Resend.
// Uses BCC batching: builds the full recipient list first (no HTTP calls in the
// inner loop), then flushes in batches of 49 BCC recipients per API call.
// For N winners this produces ceil(N/49) calls instead of N calls.
function "email/send_notify_winners" {
  input {
    // The ID of the feud to notify winners for.
    int feud_id
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    db.query winner {
      where = $db.winner.feud_id == $input.feud_id
      return = {type: "list"}
    } as $winners
  
    var $winners_total {
      value = $winners|count
    }
  
    // Phase 1: build the BCC list — pure data, zero HTTP calls.
    var $bcc_list {
      value = []
    }
  
    var $skipped {
      value = []
    }
  
    foreach ($winners) {
      each as $current {
        conditional {
          if ($current.email|is_empty) {
            array.push $skipped {
              value = {winner_id: $current.id, reason: "Missing email"}
            }
          }
        
          else {
            array.push $bcc_list {
              value = ($current.email|trim)
            }
          }
        }
      }
    }
  
    // Phase 2: flush bcc_list in batches of 49.
    // BCC hides winner addresses from each other.
    var $sent_count {
      value = 0
    }
  
    var $batch_errors {
      value = []
    }
  
    var $batches_sent {
      value = 0
    }
  
    var $current_batch {
      value = []
    }
  
    var $batch_size_counter {
      value = 0
    }
  
    // Email body differs for free vs paid feuds
    // Free feuds: no shipping, tracking, or delivery language
    conditional {
      if ($feud.is_free == true) {
        var $htmlbody {
          value = "<p>Congratulations! You are the winner of the Free FEUD <strong>" ~ $feud.title ~ "</strong>.</p><p>Thanks for competing — we hope to see you in the next one!</p><p>The FEUD Team</p>"
        }

        var $textbody {
          value = "Congratulations! You are the winner of the Free FEUD " ~ $feud.title ~ ".\n\nThanks for competing \u2014 we hope to see you in the next one!\n\nThe FEUD Team"
        }
      }

      else {
        var $htmlbody {
          value = "<p>Congratulations! You are a winner in <strong>" ~ $feud.title ~ "</strong>.</p><p>The host will contact you soon with the next steps.</p><p>The FEUD Team</p>"
        }

        var $textbody {
          value = "Congratulations! You are a winner in " ~ $feud.title ~ ".\n\nThe host will contact you soon with the next steps.\n\nThe FEUD Team"
        }
      }
    }
  
    foreach ($bcc_list) {
      each as $r {
        array.push $current_batch {
          value = $r
        }
      
        var.update $batch_size_counter {
          value = $batch_size_counter + 1
        }
      
        conditional {
          if ($batch_size_counter >= 49) {
            try_catch {
              try {
                api.request {
                  url = "https://api.resend.com/emails"
                  method = "POST"
                  params = {
                    from   : ($env.ZEPTO_FROM_NAME ~ " <" ~ $env.ZEPTO_FROM_EMAIL ~ ">")
                    to     : [$env.ZEPTO_FROM_EMAIL]
                    bcc    : $current_batch
                    subject: "You Won! " ~ $feud.title
                    html   : $htmlbody
                    text   : $textbody
                  }
                
                  headers = []
                    |push:"Authorization: Bearer " ~ $env.RESEND_API_KEY
                    |push:"Content-Type: application/json"
                    |push:"Accept: application/json"
                } as $batch_resp
              
                conditional {
                  if ($batch_resp.response.status >= 200 && $batch_resp.response.status < 300) {
                    var.update $sent_count {
                      value = $sent_count + $batch_size_counter
                    }
                  }
                
                  else {
                    array.push $batch_errors {
                      value = {
                        batch : $batches_sent + 1
                        status: $batch_resp.response.status
                        body  : $batch_resp.response.result
                      }
                    }
                  }
                }
              }
            
              catch {
                array.push $batch_errors {
                  value = ```
                    {
                      batch : $batches_sent + 1
                      status: 0
                      body  : ($error.message|first_notnull:"connection error")
                    }
                    ```
                }
              }
            }
          
            var.update $batches_sent {
              value = $batches_sent + 1
            }
          
            var.update $current_batch {
              value = []
            }
          
            var.update $batch_size_counter {
              value = 0
            }
          }
        }
      }
    }
  
    // Flush the final (possibly partial) batch.
    conditional {
      if ($batch_size_counter > 0) {
        try_catch {
          try {
            api.request {
              url = "https://api.resend.com/emails"
              method = "POST"
              params = {
                from   : ($env.ZEPTO_FROM_NAME ~ " <" ~ $env.ZEPTO_FROM_EMAIL ~ ">")
                to     : [$env.ZEPTO_FROM_EMAIL]
                bcc    : $current_batch
                subject: "You Won! " ~ $feud.title
                html   : $htmlbody
                text   : $textbody
              }
            
              headers = []
                |push:"Authorization: Bearer " ~ $env.RESEND_API_KEY
                |push:"Content-Type: application/json"
                |push:"Accept: application/json"
            } as $final_resp
          
            conditional {
              if ($final_resp.response.status >= 200 && $final_resp.response.status < 300) {
                var.update $sent_count {
                  value = $sent_count + $batch_size_counter
                }
              }
            
              else {
                array.push $batch_errors {
                  value = {
                    batch : $batches_sent + 1
                    status: $final_resp.response.status
                    body  : $final_resp.response.result
                  }
                }
              }
            }
          }
        
          catch {
            array.push $batch_errors {
              value = ```
                {
                  batch : $batches_sent + 1
                  status: 0
                  body  : ($error.message|first_notnull:"connection error")
                }
                ```
            }
          }
        }
      
        var.update $batches_sent {
          value = $batches_sent + 1
        }
      }
    }
  }

  response = {
    ok           : true
    feud_id      : $input.feud_id
    winners_total: $winners_total
    sent_count   : $sent_count
    batches_sent : $batches_sent
    skipped      : $skipped
    batch_errors : $batch_errors
  }
  guid = "t17isI3gOOrqWhVROGlXEiE5Np4"
}