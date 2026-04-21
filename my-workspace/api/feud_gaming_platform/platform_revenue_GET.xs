// Query all platform_revenue records
query platform_revenue verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int page?=1 filters=min:1
    int per_page?=50 filters=min:1|max:100
  }

  stack {
    db.query platform_revenue {
      return = {
        type  : "list"
        paging: {
          page    : $input.page
          per_page: $input.per_page
          totals  : true
        }
      }
    } as $platform_revenue
  }

  response = $platform_revenue
  guid = "C9PAP4dygBuFD3S5EUYnhtu2Erc"
}