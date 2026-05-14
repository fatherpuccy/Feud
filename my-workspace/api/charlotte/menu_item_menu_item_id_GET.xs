// Read menu_item record.
query menu_item_menu_item_id verb=GET {
  api_group = "charlotte"

  input {
    int menu_item_id? filters=min:1
  }

  stack {
    db.get menu_item {
      field_name = "id"
      field_value = $input.menu_item_id
    } as $record
  }

  response = $record
  guid = "D7qdtKjAXkW-nJFQkJ3vzmeBxT4"
}