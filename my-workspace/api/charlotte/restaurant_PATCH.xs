// Update restaurant record.
query restaurant verb=PATCH {
  api_group = "charlotte"

  input {
    int restaurant_id? filters=min:1
    dblink {
      table = "restaurant"
    }
  }

  stack {
    util.get_all_input as $raw_input
    db.patch restaurant {
      field_name = "id"
      field_value = $input.restaurant_id
      data = `$input|pick:($raw_input|keys)`|filter_null|filter_empty_text
    } as $restaurant_updated_record
  }

  response = $restaurant_updated_record
  guid = "lyquDHYXRPwM4vW-icNEXOWG974"
}