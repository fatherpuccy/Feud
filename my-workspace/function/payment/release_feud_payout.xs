// Release held funds to the seller via payment provider payout (90/10 split)
function "payment/release_feud_payout" {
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
  
    db.get user {
      field_name = "id"
      field_value = $feud.user_id
    } as $seller
  
    precondition ($seller != null) {
      error_type = "inputerror"
      error = "Seller not found"
    }
  
    precondition ($seller.provider_consumer_id != null && $seller.provider_consumer_id != "") {
      error_type = "inputerror"
      error = "Seller does not have a provider consumer ID"
    }
  
    precondition ($seller.provider_payout_destination_id != null && $seller.provider_payout_destination_id != "") {
      error_type = "inputerror"
      error = "Seller does not have a provider payout destination"
    }
  
    precondition ($seller.provider_payout_status == "ready") {
      error_type = "inputerror"
      error = "Seller payout setup is not ready"
    }
  
    // Check for existing released payout to prevent double-release
    db.query feud_payout {
      where = $db.feud_payout.feud_id == $feud.id && $db.feud_payout.status == "released"
      return = {type: "count"}
    } as $existing_payout_count
  
    precondition ($existing_payout_count == 0) {
      error_type = "inputerror"
      error = "Payout already released for this feud"
    }
  
    // Gather all held payments
    db.query feud_payment {
      where = $db.feud_payment.feud_id == $feud.id && $db.feud_payment.status == "held"
      return = {type: "list"}
    } as $payments
  
    function.run "payment/normalize_currency" {
      input = {currency: $feud.entry_fee_currency}
    } as $currency_info
  
    var $total_collected {
      value = 0
    }
  
    var $currency_mismatch {
      value = false
    }
  
    foreach ($payments) {
      each as $payment {
        var.update $total_collected {
          value = $total_collected + ($payment.amount|first_notnull:0)
        }
      
        conditional {
          if (($payment.currency|first_notnull:$currency_info.currency) != $currency_info.currency) {
            var.update $currency_mismatch {
              value = true
            }
          }
        }
      }
    }
  
    precondition ($currency_mismatch != true) {
      error_type = "inputerror"
      error = "Mixed payment currencies are not supported"
    }
  
    precondition ($total_collected > 0) {
      error_type = "inputerror"
      error = "No held payments found"
    }
  
    // 90/10 split
    var $fee_percent {
      value = $feud.platform_fee_percent|first_notnull:10
    }
  
    var $platform_fee {
      value = $total_collected * ($fee_percent / 100)
    }
  
    var $seller_amount {
      value = $total_collected - $platform_fee
    }
  
    // Round for zero-exponent currencies (e.g. JPY)
    conditional {
      if ($currency_info.exponent == 0) {
        var.update $total_collected {
          value = $total_collected|round:0
        }
      
        var.update $platform_fee {
          value = $platform_fee|round:0
        }
      
        var.update $seller_amount {
          value = $seller_amount|round:0
        }
      }
    
      else {
        var.update $platform_fee {
          value = $platform_fee|round:2
        }
      
        var.update $seller_amount {
          value = $seller_amount|round:2
        }
      }
    }
  
    // Build provider payout request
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
  
    var $site_id {
      value = ($env.PAYMENT_PROVIDER_SITE_ID|first_notnull:"")|trim
    }
  
    var $cb_payload {
      value = {
        consumerId      : $seller.provider_consumer_id
        paymentAccountId: $seller.provider_payout_destination_id
        amount          : $seller_amount
        currency        : $currency_info.currency|to_upper
        metadata        : {
          feud_id       : $feud.id
          seller_user_id: $seller.id
          total_collected: $total_collected
          platform_fee  : $platform_fee
          seller_amount : $seller_amount
          payout_type   : "winner_confirmation"
        }
      }
    }
  
    conditional {
      if ($site_id != "") {
        var.update $cb_payload {
          value = $cb_payload|set:"siteId":$site_id
        }
      }
    }
  
    var $cb_response {
      value = {}
    }
  
    // Create pending payout record before calling provider
    db.add feud_payout {
      data = {
        feud_id             : $feud.id
        seller_user_id      : $feud.user_id
        total_collected     : $total_collected
        platform_fee        : $platform_fee
        seller_amount       : $seller_amount
        currency            : $currency_info.currency
        status              : "pending"
        provider            : "centrobill"
        provider_payload_raw: $cb_payload
      }
    } as $payout
  
    try_catch {
      try {
        api.request {
          url = $base_url ~ "/payout"
          method = "POST"
          params = $cb_payload
          headers = []
            |push:"Authorization: " ~ $api_key
            |push:"Content-Type: application/json"
            |push:"Accept: application/json"
        } as $cb_response
      
        conditional {
          if ($cb_response.status_code >= 400) {
            var $cb_error_message {
              value = ($cb_response.body.message|first_notnull:"Payout provider returned an error.")|to_text
            }
          
            throw {
              name = "PayoutProviderError"
              value = $cb_error_message
            }
          }
        }
      
        // Check provider response for success
        var $payment_code {
          value = ($cb_response.body.payment.code|first_notnull:"")|to_text
        }
      
        var $payment_status {
          value = ($cb_response.body.payment.status|first_notnull:"")|to_text
        }
      
        var $provider_order_id {
          value = ($cb_response.body.payment.orderId|first_notnull:"")|to_text
        }
      
        var $provider_transaction_id {
          value = ($cb_response.body.payment.transactionId|first_notnull:"")|to_text
        }
      
        conditional {
          if ($payment_code == "0" && ($payment_status == "success" || $payment_status == "pending")) {
            // Payout accepted — mark released
            var $final_status {
              value = $payment_status == "success" ? "released" : "pending"
            }
          
            db.edit feud_payout {
              field_name = "id"
              field_value = $payout.id
              data = {
                status                 : $final_status
                provider_ref           : $provider_order_id
                provider_order_id      : $provider_order_id
                provider_transaction_id: $provider_transaction_id
                provider_status_code   : $payment_code
                provider_status_text   : $cb_response.body.payment.description|first_notnull:""
                provider_payload_raw   : $cb_response.body
              }
            } as $payout
          
            // Mark all held payments as released
            foreach ($payments) {
              each as $payment {
                db.edit feud_payment {
                  field_name = "id"
                  field_value = $payment.id
                  data = {status: "released"}
                } as $payment
              }
            }
          }
        
          else {
            // Provider returned a decline/error code
            db.edit feud_payout {
              field_name = "id"
              field_value = $payout.id
              data = {
                status                 : "failed"
                provider_ref           : $provider_order_id
                provider_order_id      : $provider_order_id
                provider_transaction_id: $provider_transaction_id
                provider_status_code   : $payment_code
                provider_status_text   : $cb_response.body.payment.description|first_notnull:"Payout declined"
                provider_payload_raw   : $cb_response.body
              }
            } as $payout
          
            throw {
              name = "PayoutDeclined"
              value = ("Payout was declined by the payment provider (code: " ~ $payment_code ~ ")")
            }
          }
        }
      }
    
      catch {
        // On any error, ensure payout record reflects failure
        db.edit feud_payout {
          field_name = "id"
          field_value = $payout.id
          data = {
            status              : "failed"
            provider_status_text: $error.message|first_notnull:$error.result|first_notnull:"Payout failed"
          }
        } as $payout
      
        throw {
          name = "PayoutError"
          value = $error.message
            |first_notnull:$error.result.message
            |first_notnull:$error.result
            |first_notnull:"An unexpected error occurred processing the payout."
        }
      }
    }
  
    // Record platform revenue
    db.add platform_revenue {
      data = {
        feud_id : $feud.id
        amount  : $platform_fee
        currency: $currency_info.currency
        source  : "platform_fee"
      }
    } as $revenue_record
  }

  response = $payout
  guid = "CTa7Cjzd-KvHNt4gTgAhAT2a850"
}