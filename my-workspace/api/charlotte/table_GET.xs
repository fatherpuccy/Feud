// Query all table records
query table verb=GET {
  api_group = "charlotte"

  input {
    int page?
  }

  stack {
    db.query table {
      return = {type: "list", paging: {page: $input.page, per_page: 30}}
    } as $table_records
  }

  response = $table_records
  guid = "1UIjmgF_8HSx0vxWDDqC2MJ9euM"
}