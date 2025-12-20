// Edit payments record
query "payments/{payments_id}" verb=PATCH {
  api_group = "Payment"

  input {
    int payments_id? filters=min:1
    dblink {
      table = "payments"
    }
  }

  stack {
    util.get_raw_input {
      encoding = "json"
      exclude_middleware = false
    } as $raw_input
  
    db.patch payments {
      field_name = "id"
      field_value = $input.payments_id
      data = `$input|pick:($raw_input|keys)`|filter_null|filter_empty_text
    } as $payments
  }

  response = $payments
}