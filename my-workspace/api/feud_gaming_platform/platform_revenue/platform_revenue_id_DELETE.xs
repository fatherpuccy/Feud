// Delete platform_revenue record.
query "platform_revenue/{platform_revenue_id}" verb=DELETE {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int platform_revenue_id? filters=min:1
  }

  stack {
    db.del platform_revenue {
      field_name = "id"
      field_value = $input.platform_revenue_id
    }
  }

  response = null
  guid = "dIP05jAUcqq0bf8S0Wee-Z9pbHQ"
}