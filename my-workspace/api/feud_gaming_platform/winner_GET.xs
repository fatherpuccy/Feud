// Query all winner records
query winner verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int page?=1 filters=min:1
    int per_page?=50 filters=min:1|max:100
  }

  stack {
    db.query winner {
      return = {
        type  : "list"
        paging: {
          page    : $input.page
          per_page: $input.per_page
          totals  : true
        }
      }
    } as $winner
  }

  response = $winner
  guid = "BTz-mecw0u6xTtZfilBoQIDM3ko"
}