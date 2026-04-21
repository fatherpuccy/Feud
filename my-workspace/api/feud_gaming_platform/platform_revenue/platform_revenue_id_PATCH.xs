// Edit platform_revenue record
query "platform_revenue/{platform_revenue_id}" verb=PATCH {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int platform_revenue_id? filters=min:1
    dblink {
      table = "platform_revenue"
    }
  }

  stack {
    util.get_raw_input {
      encoding = "json"
      exclude_middleware = false
    } as $raw_input
  
    db.patch platform_revenue {
      field_name = "id"
      field_value = $input.platform_revenue_id
      data = `$input|pick:($raw_input|keys)`|filter_null|filter_empty_text
    } as $platform_revenue
  }

  response = $platform_revenue
  guid = "7CXVHKi8VZipEAck1y9LiSN4BA0"
}