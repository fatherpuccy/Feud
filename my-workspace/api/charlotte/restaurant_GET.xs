// Read restaurant record.
query restaurant verb=GET {
  api_group = "charlotte"

  input {
    int restaurant_id? filters=min:1
  }

  stack {
    db.get restaurant {
      field_name = "id"
      field_value = $input.restaurant_id
    } as $record
  }

  response = $record
  guid = "AXTZBsZvMTDF0RfqcXVhs0ixVjg"
}