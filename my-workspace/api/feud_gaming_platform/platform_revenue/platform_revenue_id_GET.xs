// Get platform_revenue record
query "platform_revenue/{platform_revenue_id}" verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    int platform_revenue_id? filters=min:1
  }

  stack {
    db.get platform_revenue {
      field_name = "id"
      field_value = $input.platform_revenue_id
    } as $platform_revenue
  
    precondition ($platform_revenue != null) {
      error_type = "notfound"
      error = "Not Found."
    }
  }

  response = $platform_revenue
  guid = "c48Zmkw2B3t23sCb4m0EALn1NbY"
}