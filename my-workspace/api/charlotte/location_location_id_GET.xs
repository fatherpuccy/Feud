// Read location record.
query location_location_id verb=GET {
  api_group = "charlotte"

  input {
    int location_id? filters=min:1
  }

  stack {
    db.get location {
      field_name = "id"
      field_value = $input.location_id
    } as $record
  }

  response = $record
  guid = "vED0md_cbI6NZdjF0d3ZYFc6EiQ"
}