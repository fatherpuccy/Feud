// Add menu_item record
query menu_item verb=POST {
  api_group = "charlotte"

  input {
    int location_id
    text name
    text description?
    decimal price
    text category
    text image_url?
    bool available?
  }

  stack {
    db.add menu_item {
      data = {
        location_id: $input.location_id
        name       : $input.name
        description: $input.description
        price      : $input.price
        category   : $input.category
        image_url  : $input.image_url
        available  : $input.available
      }
    } as $model
  }

  response = $model
  guid = "A0Bx00jlJaJuFzSeuzydykOwQLk"
}