table table {
  auth = false

  schema {
    int id
    timestamp created_at?=now {
      visibility = "private"
    }
  
    int table_number?
    text qr_code_url? filters=trim
  
    // Reference to the location where the table is situated.
    int location_id? {
      table = "location"
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  guid = "PoqSRnJXdxrCmuBXZKmLK6Qu9Bo"
}