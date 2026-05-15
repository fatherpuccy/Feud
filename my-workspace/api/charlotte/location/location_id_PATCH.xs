// Update location record.
query "location/{location_id}" verb=PATCH {
  api_group = "charlotte"

  input {
    int location_id? filters=min:1
    dblink {
      table = "location"
    }
  }

  stack {
    util.get_all_input as $raw_input
    db.patch location {
      field_name = "id"
      field_value = $input.location_id
      data = `$input|pick:($raw_input|keys)`|filter_null|filter_empty_text
    } as $location_updated_record
  }

  response = $location_updated_record
  guid = "p_F5p--5Ft3SMCyZzr0FyBooSeE"
}