// This API allows a user who has already purchased access to a game to officially join the game once it becomes active.
query join_game verb=POST {
  api_group = "Feud Gaming Platform"
  auth = "user"

  input {
    // The unique ID of the player joining the game
    int user_id
  
    // The unique ID of the active game they’re joining
    int game_id
  }

  stack {
    db.query game_pass {
      where = $db.game_pass.user_id == $input.user_id && $db.game_pass.game_id == $input.game_id
      return = {type: "list"}
    } as $game_pass1
  
    conditional {
      if (($game_pass1|count) > 0) {
        return {
          value = "You already joined this game"
        }
      }
    
      else {
        db.add game_room {
          data = {
            created_at     : "now"
            game_id        : $input.game_id
            user_id        : $input.user_id
            joined_at      : now
            status         : `"joined"`
            rank           : `null`
            is_winner      : false
            completion_time: null
            attempt_number : 1
            is_retry       : false
            bonus_used     : false
            retry_granted  : false
          }
        } as $game_room1
      
        return {
          value = "User successfully joined the game."
        }
      }
    }
  }

  response = $model
  tags = ["game"]
}