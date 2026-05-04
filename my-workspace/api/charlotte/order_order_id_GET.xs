// Read order record.
query order_order_id verb=GET {
  api_group = "charlotte"

  input {
    int order_id? filters=min:1
  }

  stack {
    db.get customer_order {
      field_name = "id"
      field_value = $input.order_id
    } as $record
  }

  response = $record
  guid = "vIoSvcs12kDgSVeBbW1vOzvQqzw"
}