// Delete menu_item record.
query menu_item verb=DELETE {
  api_group = "charlotte"

  input {
    int menu_item_id? filters=min:1
  }

  stack {
    db.del menu_item {
      field_name = "id"
      field_value = $input.menu_item_id
    }
  }

  response = null
  guid = "4iiL7s_-OwURqr9NMOzi1dGxFRQ"
}