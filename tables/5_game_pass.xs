table game_pass {
  auth = false

  schema {
    int id
    timestamp created_at?=now
    timestamp purchase_date?
    int user_id? {
      table = "user"
    }
  
    int game_id? {
      table = "game"
    }
  
    // Status of the payment for the game pass
    text payment_status? filters=trim
  }

  index = [
    {type: "primary", field: [{name: "id"}]}
    {type: "btree", field: [{name: "created_at", op: "desc"}]}
  ]
}