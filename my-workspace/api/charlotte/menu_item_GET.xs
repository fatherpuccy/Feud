// Query all menu_item records
query menu_item verb=GET {
  api_group = "charlotte"

  input {
    int page?
  }

  stack {
    db.query menu_item {
      return = {type: "list", paging: {page: $input.page, per_page: 30}}
    } as $menu_item_records
  }

  response = $menu_item_records
  guid = "3BQtnjwwPLVS9u7xNntrvwqoP3Q"
}