// Update order record.
query order verb=PATCH {
  api_group = "charlotte"

  input {
    int order_id? filters=min:1
    dblink {
      table = "customer_order"
    }
  }

  stack {
    util.get_all_input as $raw_input
    db.patch customer_order {
      field_name = "id"
      field_value = $input.order_id
      data = `$input|pick:($raw_input|keys)`|filter_null|filter_empty_text
    } as $order_updated_record
  }

  response = $order_updated_record
  guid = "1ZZ3XGrSYld6eWYYdxp6EQoJ1kA"
}