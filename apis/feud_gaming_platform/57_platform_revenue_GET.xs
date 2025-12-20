// Query all platform_revenue records
query platform_revenue verb=GET {
  api_group = "Feud Gaming Platform"

  input {
  }

  stack {
    db.query platform_revenue {
      return = {type: "list"}
    } as $platform_revenue
  }

  response = $platform_revenue
}