// Read table record.
query table_table_id verb=GET {
  api_group = "charlotte"

  input {
    int table_id? filters=min:1
  }

  stack {
    db.get table {
      field_name = "id"
      field_value = $input.table_id
    } as $record
  }

  response = $record
  guid = "Twq6vWEzjBwFaBCU9P0djFfDai0"
}