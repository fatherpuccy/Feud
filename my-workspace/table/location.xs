table location {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int restaurant_id {
      table = "restaurant"
    }
  
    text name filters=trim
    text address filters=trim
    text manager_name filters=trim
    email manager_email filters=trim|lower
    text access_key filters=trim
    text logo_url?
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
    {type: "btree", field: [{name: "restaurant_id", op: "asc"}]}
  ]

  guid = "Jc__Ghq3pDuLiaqUEnNpKxYdfFE"
}