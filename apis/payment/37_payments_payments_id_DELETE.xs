// Delete payments record.
query "payments/{payments_id}" verb=DELETE {
  api_group = "Payment"

  input {
    int payments_id? filters=min:1
  }

  stack {
    db.del payments {
      field_name = "id"
      field_value = $input.payments_id
    }
  }

  response = null
}