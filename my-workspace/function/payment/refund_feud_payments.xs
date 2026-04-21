// Refund all held payments for a feud via payment provider credit
function "payment/refund_feud_payments" {
  input {
    int feud_id
  }

  stack {
    db.get feud {
      field_name = "id"
      field_value = $input.feud_id
    } as $feud
  
    precondition ($feud != null) {
      error_type = "inputerror"
      error = "Feud not found"
    }
  
    // Gather all held payments eligible for refund
    db.query feud_payment {
      where = $db.feud_payment.feud_id == $feud.id && $db.feud_payment.status == "held"
      return = {type: "list"}
    } as $payments
  
    var $api_key {
      value = ($env.PAYMENT_PROVIDER_API_KEY|first_notnull:"")|trim
    }
  
    precondition ($api_key != "") {
      error_type = "inputerror"
      error = "PAYMENT_PROVIDER_API_KEY is not configured"
    }
  
    var $base_url {
      value = ($env.PAYMENT_PROVIDER_API_BASE_URL|first_notnull:"https://stage.api.centrobill.com")|trim
    }
  
    var $refunded_count {
      value = 0
    }
  
    var $skipped_count {
      value = 0
    }
  
    var $failed_count {
      value = 0
    }
  
    var $refund_errors {
      value = []
    }
  
    foreach ($payments) {
      each as $payment {
        var $txn_id {
          value = ($payment.provider_transaction_id|first_notnull:"")|trim
        }
      
        conditional {
          if ($txn_id == "") {
            // No provider transaction ID - mark as refunded locally
            db.edit feud_payment {
              field_name = "id"
              field_value = $payment.id
              data = {
                status              : "refunded"
                provider_status_text: "Refunded locally — no provider transaction"
              }
            } as $payment
          
            conditional {
              if ($payment.entry_id != null) {
                db.get feud_entry {
                  field_name = "id"
                  field_value = $payment.entry_id
                } as $entry
              
                conditional {
                  if ($entry != null && $entry.status != "refunded") {
                    db.edit feud_entry {
                      field_name = "id"
                      field_value = $payment.entry_id
                      data = {status: "refunded"}
                    } as $entry
                  }
                }
              }
            }
          
            var.update $refunded_count {
              value = $refunded_count + 1
            }
          }
        
          else {
            // Call provider credit endpoint for full refund
            try_catch {
              try {
                api.request {
                  url = $base_url ~ "/payment/" ~ $txn_id ~ "/credit"
                  method = "POST"
                  params = {
                    reason: "Feud cancelled — full refund for feud " ~ ($feud.id|to_text)
                  }
                
                  headers = []
                    |push:"Authorization: " ~ $api_key
                    |push:"Content-Type: application/json"
                    |push:"Accept: application/json"
                } as $cb_response
              
                conditional {
                  if ($cb_response.status_code >= 400) {
                    var $cb_err {
                      value = ($cb_response.body.message|first_notnull:"Provider refund failed")|to_text
                    }
                  
                    throw {
                      name = "RefundProviderError"
                      value = $cb_err
                    }
                  }
                }
              
                var $credit_code {
                  value = ($cb_response.body.payment.code|first_notnull:"")|to_text
                }
              
                var $credit_status {
                  value = ($cb_response.body.payment.status|first_notnull:"")|to_text
                }
              
                conditional {
                  if ($credit_code == "0" && ($credit_status == "success" || $credit_status == "pending")) {
                    db.edit feud_payment {
                      field_name = "id"
                      field_value = $payment.id
                      data = {
                        status                 : "refunded"
                        provider_order_id      : ($cb_response.body.payment.orderId|first_notnull:"")|to_text
                        provider_transaction_id: ($cb_response.body.payment.transactionId|first_notnull:$txn_id)|to_text
                        provider_status_code   : $credit_code
                        provider_status_text   : $cb_response.body.payment.description|first_notnull:"APPROVED"
                        provider_payload_raw   : $cb_response.body
                      }
                    } as $payment
                  
                    conditional {
                      if ($payment.entry_id != null) {
                        db.get feud_entry {
                          field_name = "id"
                          field_value = $payment.entry_id
                        } as $entry
                      
                        conditional {
                          if ($entry != null && $entry.status != "refunded") {
                            db.edit feud_entry {
                              field_name = "id"
                              field_value = $payment.entry_id
                              data = {status: "refunded"}
                            } as $entry
                          }
                        }
                      }
                    }
                  
                    var.update $refunded_count {
                      value = $refunded_count + 1
                    }
                  }
                
                  else {
                    // Provider declined the refund
                    db.edit feud_payment {
                      field_name = "id"
                      field_value = $payment.id
                      data = {
                        provider_status_code: $credit_code
                        provider_status_text: $cb_response.body.payment.description|first_notnull:"Refund declined"
                        provider_payload_raw: $cb_response.body
                      }
                    } as $payment
                  
                    var.update $failed_count {
                      value = $failed_count + 1
                    }
                  
                    array.push $refund_errors {
                      value = "Payment " ~ ($payment.id|to_text) ~ ": declined (code " ~ $credit_code ~ ")"
                    }
                  }
                }
              }
            
              catch {
                var.update $failed_count {
                  value = $failed_count + 1
                }
              
                array.push $refund_errors {
                  value = "Payment " ~ ($payment.id|to_text) ~ ": " ~ ($error.message|first_notnull:"Unknown error")
                }
              }
            }
          }
        }
      }
    }
  
    // Also mark any remaining authorized (never-held) payments as refunded
    db.query feud_payment {
      where = $db.feud_payment.feud_id == $feud.id && $db.feud_payment.status == "authorized"
      return = {type: "list"}
    } as $authorized_payments
  
    foreach ($authorized_payments) {
      each as $auth_payment {
        db.edit feud_payment {
          field_name = "id"
          field_value = $auth_payment.id
          data = {
            status              : "refunded"
            provider_status_text: "Cancelled before capture"
          }
        } as $auth_payment
      
        conditional {
          if ($auth_payment.entry_id != null) {
            db.get feud_entry {
              field_name = "id"
              field_value = $auth_payment.entry_id
            } as $auth_entry
          
            conditional {
              if ($auth_entry != null && $auth_entry.status != "refunded") {
                db.edit feud_entry {
                  field_name = "id"
                  field_value = $auth_payment.entry_id
                  data = {status: "refunded"}
                } as $auth_entry
              }
            }
          }
        }
      
        var.update $refunded_count {
          value = $refunded_count + 1
        }
      }
    }
  }

  response = {
    refunded      : true
    refunded_count: $refunded_count
    skipped_count : $skipped_count
    failed_count  : $failed_count
    errors        : $refund_errors
  }

  guid = "SwtPukt2y98zbC-b0eFArf4dPwM"
}