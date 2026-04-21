// Query all referral (retry grant) records
query retry_grants verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int page?=1 filters=min:1
    int per_page?=50 filters=min:1|max:100
  }

  stack {
    db.query referral {
      return = {
        type  : "list"
        paging: {
          page    : $input.page
          per_page: $input.per_page
          totals  : true
        }
      }
    } as $retry_grants
  }

  response = $retry_grants
  guid = "MCuB_8IvhqAVeJGbohzIsgHNLv8"
}