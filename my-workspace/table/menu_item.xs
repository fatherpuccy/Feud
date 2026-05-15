table menu_item {
  auth = false

  schema {
    int id
    timestamp created_at?=now {
      visibility = "private"
    }
  
    text name? filters=trim
    text description? filters=trim
    decimal price?
    text category? filters=trim
    text image_url? filters=trim
    bool available?
  
    // Reference to the location where the menu item is available.
    int location_id? {
      table = "location"
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  guid = "ass-BHPqpsZdOu685HynNd2K2MU"
}