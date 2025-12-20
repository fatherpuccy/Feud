// stores the 25 % revenue cut from each game after prizes are distributed
table platform_revenue {
  auth = false

  schema {
    int id
    timestamp created_at?=now
  
    // Links revenue entry to a specific game
    int game_id? {
      table = "game"
    }
  
    // the amount earned by the platform
    decimal amount?
  
    // type of revenue
    text source? filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]

  tags = ["payment"]
}