// Add location record
query location verb=POST {
  api_group = "charlotte"

  input {
    int restaurant_id
    text name
    text address
    text manager_name
    text manager_email
    text access_key
  }

  stack {
    db.add location {
      data = {
        restaurant_id: $input.restaurant_id
        name         : $input.name
        address      : $input.address
        manager_name : $input.manager_name
        manager_email: $input.manager_email
        access_key   : $input.access_key
      }
    } as $model
  }

  response = $model
  guid = "ialn8P9XOlfFmIiyYtI9mY6lWyQ"
}