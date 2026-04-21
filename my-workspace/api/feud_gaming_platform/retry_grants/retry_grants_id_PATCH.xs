// Edit referral (retry grant) record
query "retry_grants/{retry_grants_id}" verb=PATCH {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int retry_grants_id? filters=min:1
    dblink {
      table = "referral"
    }
  }

  stack {
    util.get_raw_input {
      encoding = "json"
      exclude_middleware = false
    } as $raw_input
  
    db.patch referral {
      field_name = "id"
      field_value = $input.retry_grants_id
      data = `$input|pick:($raw_input|keys)`|filter_null|filter_empty_text
    } as $retry_grants
  }

  response = $retry_grants
  guid = "4dxMcT08PrgVUaMnqQFYr6sz6xo"
}