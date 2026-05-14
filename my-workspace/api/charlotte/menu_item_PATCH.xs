// Update menu_item record.
query menu_item verb=PATCH {
  api_group = "charlotte"

  input {
    int menu_item_id? filters=min:1
    dblink {
      table = "menu_item"
    }
  }

  stack {
    util.get_all_input as $raw_input
    db.patch menu_item {
      field_name = "id"
      field_value = $input.menu_item_id
      data = `$input|pick:($raw_input|keys)`|filter_null|filter_empty_text
    } as $menu_item_updated_record
  }

  response = $menu_item_updated_record
  guid = "PMRlI_6CwGxKWAr5dCCZPTVu2gs"
}