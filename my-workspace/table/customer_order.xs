table customer_order {
  auth = false

  schema {
    int id
    timestamp created_at?=now {
      visibility = "private"
    }
  
    int location_id? {
      table = ""
    }
  
    text table_id? filters=trim
    text items? filters=trim
    decimal total?
    text status? filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  guid = "H6838giwWX8AlEFSnETV1U-S9Rs"
}