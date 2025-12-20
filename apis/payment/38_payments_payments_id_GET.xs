// Get payments record
query "payments/{payments_id}" verb=GET {
  api_group = "Payment"

  input {
    int payments_id? filters=min:1
  }

  stack {
    db.get payments {
      field_name = "id"
      field_value = $input.payments_id
    } as $payments
  
    precondition ($payments != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $payments
}