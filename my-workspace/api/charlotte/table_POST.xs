// Add table record
query table verb=POST {
  api_group = "charlotte"

  input {
    int location_id
    int table_number
    text qr_code_url
  }

  stack {
    db.add table {
      data = {
        location_id : $input.location_id
        table_number: $input.table_number
        qr_code_url : $input.qr_code_url
      }
    } as $model
  }

  response = $model
  guid = "BvgO6CBUSR-a4sYm7A17gGs9_0c"
}