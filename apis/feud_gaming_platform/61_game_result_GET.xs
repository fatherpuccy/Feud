// Retrieves the results for a specific game, including player ranks and user details.
query game_result verb=GET {
  api_group = "Feud Gaming Platform"

  input {
    // The ID of the game to retrieve results for.
    int game_id
  }

  stack {
    // Fetch game results with user details, sorted by rank.
    db.query game_room {
      join = {
        user: {table: "user", where: $db.game_room.user_id == $db.user.id}
      }
    
      where = $db.game_room.game_id == $input.game_id
      sort = {game_room.rank: "asc"}
      eval = {
        username       : $db.user.username
        profile_picture: $db.user.profile_picture
      }
    
      return = {type: "list"}
    } as $game_results
  }

  response = $game_results
}