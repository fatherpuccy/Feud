// Retrieve all winners and their associated game results after a feud ends.
query get_winner_results verb=GET {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // Filter winners by a specific game
    int game_id
  }

  stack {
    db.query winner {
      where = $input.game_id == $input.game_id
      return = {type: "list"}
      output = ["rank", "prize_amount", "user_id", "game_id"]
    } as $model
  }

  response = {result1: $model}
  tags = ["winner"]
}