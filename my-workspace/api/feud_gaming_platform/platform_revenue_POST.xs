// Add platform_revenue record
query platform_revenue verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "feud_admin"

  input {
    dblink {
      table = "platform_revenue"
    }
  }

  stack {
    db.add platform_revenue {
      data = {created_at: "now"}
    } as $platform_revenue
  }

  response = $platform_revenue
  guid = "iPA_fztFZlUWnDrMxgfWgZm6blE"
}