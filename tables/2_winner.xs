table winner {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    int rank?
    decimal prize_amount?
    int user_id? {
      table = "user"
    }
  
    int game_id? {
      table = "game"
    }
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]
}