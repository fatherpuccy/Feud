// Retrieves the status of a feud payment by payment record ID.
query "payment/status" verb=GET {
  api_group = "Payment"
  auth = "user"

  input {
    int payment_id filters=min:1
  }

  stack {
    db.get feud_payment {
      field_name = "id"
      field_value = $input.payment_id
    } as $payment_record
  
    precondition ($payment_record != null) {
      error_type = "notfound"
      error = "Payment record not found."
    }
  
    var $status {
      value = $payment_record.status
    }
  
    var $is_succeeded {
      value = $status == "held" || $status == "released"
    }
  
    var $response_data {
      value = {
        payment_id             : $payment_record.id
        status                 : $status
        succeeded              : $is_succeeded
        amount                 : $payment_record.amount
        currency               : $payment_record.currency
        provider               : $payment_record.provider
        provider_order_id      : $payment_record.provider_order_id
        provider_transaction_id: $payment_record.provider_transaction_id
        provider_status_code   : $payment_record.provider_status_code
        provider_status_text   : $payment_record.provider_status_text
        created_at             : $payment_record.created_at
      }
    }
  }

  response = $response_data
  guid = "6sa_cHOu-EYEvuR2h0Ba3vfluAg"
}