// Query all order records
query order verb=GET {
  api_group = "charlotte"

  input {
    int page?
  }

  stack {
    db.query customer_order {
      return = {type: "list", paging: {page: $input.page, per_page: 30}}
    } as $order_records
  }

  response = $order_records
  guid = "yjwpY4afHizr3GU_fD5DC_Ci5C0"
}