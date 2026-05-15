// Delete table record.
query table verb=DELETE {
  api_group = "charlotte"

  input {
    int table_id? filters=min:1
  }

  stack {
    db.del table {
      field_name = "id"
      field_value = $input.table_id
    }
  }

  response = null
  guid = "b1oT6t0SKs66vCnt-967enhg-JM"
}