// Add order record
query order verb=POST {
  api_group = "charlotte"

  input {
    int location_id
    text table_id
    text items
    decimal total
    text status
  }

  stack {
    db.add customer_order {
      data = {
        location_id: $input.location_id
        table_id   : $input.table_id
        items      : $input.items
        total      : $input.total
        status     : $input.status
      }
    } as $model
  }

  response = $model
  guid = "M_sY5vi6GRgIwOIdiJPAmeJS1uw"
}