// stores the 10 % revenue cut from each game after prizes are distributed
table platform_revenue {
  auth = false

  schema {
    int id
    timestamp created_at?=now
  
    // Links revenue entry to a specific feud
    int feud_id? {
      table = "feud"
    }
  
    // the amount earned by the platform
    decimal amount?
  
    // type of revenue
    text source? filters=trim
  
    text currency? filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
    {
      type : "btree|unique"
      field: [{name: "feud_id", op: "asc"}, {name: "source", op: "asc"}]
    }
  ]

  tags = ["payment"]
  guid = "FmtRo_sUijWSQwQR60VzMpaQn4E"
}