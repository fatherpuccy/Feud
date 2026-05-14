// Delete location record.
query location verb=DELETE {
  api_group = "charlotte"

  input {
    int location_id? filters=min:1
  }

  stack {
    db.del location {
      field_name = "id"
      field_value = $input.location_id
    }
  }

  response = null
  guid = "AF4KQmRjOgT1Ippc24jss1uz1XY"
}